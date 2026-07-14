import Image from "next/image";

const HeroSection = () => {
  return (
    <main className="min-h-screen bg-[var(--background)] py-20">
      <section className="mx-auto max-w-7xl px-5">
        <div className="overflow-hidden rounded-[2rem] border border-[rgba(33,42,59,0.08)] bg-[#f7ead2] shadow-soft-lg">
          <div className="grid gap-8 px-6 py-10 md:grid-cols-[1.25fr_1fr_0.95fr] md:px-12 md:py-16 lg:gap-10">
            <div className="flex flex-col justify-center gap-6">
              <div>
                <h1 className="mt-4 text-4xl font-semibold leading-tight text-[var(--text-primary)] md:text-5xl font-serif">
                  Your Library
                </h1>
              </div>
              <p className="max-w-xl text-lg leading-8 text-[var(--text-secondary)]">
                Convert your books into interactive AI conversations. Listen,
                learn, and discuss your favorite reads.
              </p>
              <button
                className="btn-primary w-fit rounded-[14px] px-6 py-3 text-base"
                // onClick={() => {
                //   router.push("/books/new");
                // }}
              >
                + Add new book
              </button>
            </div>

            <div className="flex items-center justify-center">
              <div className="relative w-full max-w-[420px]">
                <Image
                  src="/assets/hero-illustration.png"
                  alt="Vintage books and globe"
                  width={520}
                  height={420}
                  className="mx-auto rounded-[2rem] object-contain"
                />
              </div>
            </div>

            <div className="rounded-[2rem] bg-white p-6 shadow-soft-md ring-1 ring-[rgba(33,42,59,0.06)] sm:p-8 h-fit">
              <div className="space-y-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#f8f4e9] text-lg font-semibold text-[var(--text-primary)]">
                    1
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      Upload PDF
                    </p>
                    <p className="text-sm text-[var(--text-secondary)]">
                      Add your book file
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#f8f4e9] text-lg font-semibold text-[var(--text-primary)]">
                    2
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      AI Processing
                    </p>
                    <p className="text-sm text-[var(--text-secondary)]">
                      We analyze the content
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#f8f4e9] text-lg font-semibold text-[var(--text-primary)]">
                    3
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      Voice Chat
                    </p>
                    <p className="text-sm text-[var(--text-secondary)]">
                      Discuss with AI
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default HeroSection;
