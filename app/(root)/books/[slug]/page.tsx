"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getBookBySlug } from "@/lib/actions/book.actions";
import VapiControls from "@/components/VapiControls";
import { IBook } from "@/types";

interface Book {
  _id: string;
  title: string;
  author: string;
  coverURL?: string;
  persona?: string;
}

export default function BookDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const router = useRouter();
  const { slug } = use(params);
  const [book, setBook] = useState<IBook | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBook = async () => {
      const result = await getBookBySlug(slug);
      if (result.success) {
        setBook(result.data);
      } else {
        router.push("/");
      }
      setLoading(false);
    };

    fetchBook();
  }, [slug, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!book) {
    return null;
  }

  return (
    <div className="book-page-container min-h-screen bg-gradient-to-b from-[#f9f7f4] to-white py-12 px-4">
      {/* Floating Back Button */}
      <button
        onClick={() => router.back()}
        className="back-btn-floating fixed top-24 left-6 w-12 h-12 rounded-full bg-white border-2 border-gray-200 shadow-lg flex items-center justify-center hover:shadow-xl transition-shadow duration-200 z-50"
        aria-label="Go back"
      >
        <ArrowLeft className="w-5 h-5 text-gray-700" />
      </button>

      {/* Transcript Area */}
      <VapiControls book={book} />
    </div>
  );
}
