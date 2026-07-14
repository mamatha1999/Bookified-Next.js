"use client";

import { useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Upload, X } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { cn, parsePDFFile } from "@/lib/utils";
import {
  ACCEPTED_IMAGE_TYPES,
  ACCEPTED_PDF_TYPES,
  DEFAULT_VOICE,
  MAX_FILE_SIZE,
  MAX_IMAGE_SIZE,
  voiceCategories,
  voiceOptions,
} from "@/lib/constants";
import { useAuth } from "@clerk/nextjs";
import { toast } from "sonner";
import {
  checkBookExists,
  CreateBooks,
  saveBookSegments,
} from "@/lib/actions/book.actions";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";

const formSchema = z.object({
  pdfFile: z
    .any()
    .refine((file) => file instanceof File && file.size > 0, {
      message: "Please upload a PDF file.",
    })
    .refine((file) => file instanceof File && file.size <= MAX_FILE_SIZE, {
      message: `PDF file must be ${Math.round(MAX_FILE_SIZE / (1024 * 1024))}MB or smaller.`,
    })
    .refine(
      (file) => file instanceof File && ACCEPTED_PDF_TYPES.includes(file.type),
      {
        message: "Please upload a valid PDF document.",
      },
    ),
  coverImage: z
    .any()
    .optional()
    .refine(
      (file) => file === undefined || (file instanceof File && file.size > 0),
      {
        message: "Please upload a valid cover image.",
      },
    )
    .refine(
      (file) =>
        file === undefined ||
        (file instanceof File && file.size <= MAX_IMAGE_SIZE),
      {
        message: `Cover image must be ${Math.round(MAX_IMAGE_SIZE / (1024 * 1024))}MB or smaller.`,
      },
    )
    .refine(
      (file) =>
        file === undefined ||
        (file instanceof File && ACCEPTED_IMAGE_TYPES.includes(file.type)),
      {
        message: "Please upload a valid image file.",
      },
    ),
  title: z.string().trim().min(1, { message: "Title is required." }),
  author: z.string().trim().min(1, { message: "Author name is required." }),
  persona: z.string().min(1, { message: "Please choose a voice." }),
});

type FormValues = z.infer<typeof formSchema>;

function LoadingOverlay() {
  return (
    <div className="loading-wrapper">
      <div className="loading-shadow-wrapper">
        <div className="loading-shadow bg-[var(--bg-card)] p-8">
          <div className="loading-animation size-12 rounded-full border-4 border-[var(--bg-secondary)] border-t-[#663820]" />
          <div className="text-center space-y-2">
            <h3 className="loading-title">Preparing your book</h3>
            <p className="text-sm text-[var(--text-secondary)]">
              We are turning your manuscript into an immersive reading
              experience.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

const UploadForm = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const { userId } = useAuth();
  const router = useRouter();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      author: "",
      pdfFile: undefined,
      coverImage: undefined,
      persona: DEFAULT_VOICE,
    },
  });

  const pdfFile = useWatch({ control: form.control, name: "pdfFile" }) as
    | File
    | undefined;
  const coverImage = useWatch({ control: form.control, name: "coverImage" }) as
    | File
    | undefined;

  //On Begin Synthesis
  const onSubmit = async (data: FormValues) => {
    if (!userId) {
      return toast.error("Please login to upload the books");
    }
    setIsSubmitting(true);

    //PostHog -> Track Book Uploads...

    try {
      const existsCheck = await checkBookExists(data.title);
      const fileTitle = data.title.replace(/\s+/g, "-").toLocaleLowerCase();
      const pdfFile = data.pdfFile;
      const parsedPDF = await parsePDFFile(pdfFile);

      if (parsedPDF.content.length === 0) {
        toast.error(
          "Failed to parse PDF. Please try again with different file",
        );
        return;
      }

      const uploadedPDFBlob = await upload(fileTitle, pdfFile, {
        access: "public",
        handleUploadUrl: "/api/upload",
        contentType: "application/pdf",
      });

      let coverURL: string;

      if (data.coverImage && data.coverImage.length > 0) {
        const coverFile = data.coverImage;
        const uploadCoverBlob = await upload(
          `${fileTitle}_cover.png`,
          coverFile,
          {
            access: "public",
            handleUploadUrl: "/api/upload",
            contentType: coverFile.type,
          },
        );
        coverURL = uploadCoverBlob.url;
      } else {
        const response = await fetch(parsedPDF.cover);
        const blob = await response.blob();
        const uploadCoverBlob = await upload(`${fileTitle}_cover.png`, blob, {
          access: "public",
          handleUploadUrl: "/api/upload",
          contentType: "image/png",
        });
        coverURL = uploadCoverBlob.url;
      }

      //Post Books to Database
      const book = await CreateBooks({
        clerkId: userId,
        title: data.title,
        author: data.author,
        persona: data.persona,
        fileURL: uploadedPDFBlob.url,
        fileBlobKey: uploadedPDFBlob.pathname,
        coverURL,
        fileSize: pdfFile.size,
      });

      if (!book.success) {
        throw new Error("Failed to create book");
      }

      //Check if book already exists
      if (existsCheck.exists && existsCheck.book) {
        toast.info("Book with same title already exists");
        form.reset();
        router.push(`/books/${existsCheck.book.slug}`);
        return;
      }

      //Create segments for the books
      const segments = await saveBookSegments(
        book.data._id,
        userId,
        parsedPDF.content,
      );

      await toast.success("Book added successfully.");

      if (!segments.success) {
        toast.error("Failed to save book segments");
        throw new Error("Failed to save book segments");
      }

      form.reset();
      router.push(`/`);
      // router.push(`/books/${book.data.slug}`);
    } catch (e) {
      console.error(e);
      toast.error("Failed to upload book. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderUploadDropzone = (
    fieldName: "pdfFile" | "coverImage",
    label: string,
    hint: string,
    icon: React.ReactNode,
    acceptedTypes: string,
    inputRef: React.RefObject<HTMLInputElement | null>,
    selectedFile: File | undefined,
    onRemove: () => void,
  ) => {
    const isUploaded = Boolean(selectedFile);

    return (
      <FormField
        control={form.control}
        name={fieldName}
        render={({ field }) => (
          <FormItem>
            <FormLabel className="form-label">{label}</FormLabel>
            <FormControl>
              <label
                className={cn(
                  "upload-dropzone w-full border-2 border-dashed border-[var(--border-subtle)] px-6 py-5",
                  isUploaded && "upload-dropzone-uploaded",
                )}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept={acceptedTypes}
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    field.onChange(file ?? undefined);
                  }}
                />
                {isUploaded ? (
                  <div className="flex w-full items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="upload-dropzone-icon flex h-10 w-10 items-center justify-center rounded-full bg-white/70">
                        {icon}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {selectedFile?.name}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {selectedFile?.size
                            ? `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`
                            : "Uploaded"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="upload-dropzone-remove"
                      onClick={(event) => {
                        event.preventDefault();
                        onRemove();
                        field.onChange(undefined);
                        if (inputRef.current) {
                          inputRef.current.value = "";
                        }
                      }}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center text-center">
                    <div className="upload-dropzone-icon mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-secondary)]">
                      {icon}
                    </div>
                    <p className="upload-dropzone-text">
                      Click to upload {label.toLowerCase()}
                    </p>
                    <p className="upload-dropzone-hint">{hint}</p>
                  </div>
                )}
              </label>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    );
  };

  return (
    <div className="new-book-wrapper">
      {isSubmitting ? <LoadingOverlay /> : null}
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-8 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-7 shadow-[var(--shadow-soft)] md:p-8"
        >
          <div className="space-y-8">
            {renderUploadDropzone(
              "pdfFile",
              "PDF file upload",
              "PDF file (max 50MB)",
              <Upload className="h-5 w-5" />,
              ".pdf",
              pdfInputRef,
              pdfFile,
              () =>
                form.setValue("pdfFile", undefined, { shouldValidate: true }),
            )}

            {renderUploadDropzone(
              "coverImage",
              "Cover image upload",
              "Leave empty to auto-generate from PDF",
              <ImagePlus className="h-5 w-5" />,
              "image/*",
              coverInputRef,
              coverImage,
              () =>
                form.setValue("coverImage", undefined, {
                  shouldValidate: true,
                }),
            )}

            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="form-label">Title</FormLabel>
                  <FormControl>
                    <input
                      {...field}
                      className="form-input"
                      placeholder="ex: Rich Dad Poor Dad"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="author"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="form-label">Author Name</FormLabel>
                  <FormControl>
                    <input
                      {...field}
                      className="form-input"
                      placeholder="ex: Robert Kiyosaki"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="persona"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="form-label">
                    Choose Assistant Voice
                  </FormLabel>
                  <div className="space-y-4">
                    {/* Male Voices */}
                    <div>
                      <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[var(--text-secondary)]">
                        Male Voices
                      </p>
                      <div className="grid gap-3 md:grid-cols-3">
                        {voiceCategories.male?.map((category) => {
                          const voice =
                            voiceOptions[category as keyof typeof voiceOptions];
                          return (
                            <label
                              key={voice.id}
                              className={cn(
                                "voice-selector-option voice-selector-option-default flex h-full flex-col items-start text-left",
                                field.value === voice.name &&
                                  "voice-selector-option-selected",
                              )}
                            >
                              <input
                                type="radio"
                                className="sr-only"
                                value={voice.name}
                                checked={field.value === voice.name}
                                onChange={() => field.onChange(voice.name)}
                              />
                              <span className="text-base font-semibold text-[var(--text-primary)]">
                                {voice.name}
                              </span>
                              <span className="mt-1 text-sm text-[var(--text-secondary)]">
                                {voice.description}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                    {/* Female Voices */}
                    <div>
                      <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[var(--text-secondary)]">
                        Female Voices
                      </p>
                      <div className="grid gap-3 md:grid-cols-2">
                        {voiceCategories.female?.map((category) => {
                          const femaleVoice =
                            voiceOptions[category as keyof typeof voiceOptions];
                          return (
                            <label
                              key={femaleVoice.id}
                              className={cn(
                                "voice-selector-option voice-selector-option-default flex h-full flex-col items-start text-left",
                                field.value === femaleVoice.name &&
                                  "voice-selector-option-selected",
                              )}
                            >
                              <input
                                type="radio"
                                className="sr-only"
                                value={femaleVoice.name}
                                checked={field.value === femaleVoice.name}
                                onChange={() =>
                                  field.onChange(femaleVoice.name)
                                }
                              />
                              <span className="text-base font-semibold text-[var(--text-primary)]">
                                {femaleVoice.name}
                              </span>
                              <span className="mt-1 text-sm text-[var(--text-secondary)]">
                                {femaleVoice.description}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <Button type="submit" className="form-btn">
            Begin Synthesis
          </Button>
        </form>
      </Form>
    </div>
  );
};

export default UploadForm;
