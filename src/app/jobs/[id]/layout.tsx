import type { Metadata } from "next";
import { cache } from "react";
import { prisma } from "@/lib/prisma";

const getJob = cache(async (id: string) => {
  try {
    return await prisma.job.findUnique({ where: { id }, include: { company: true } });
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const job = await getJob(params.id);
  if (!job) return { title: "Job not found | NextHire", robots: { index: false } };

  const companyName = job.company?.name || "NextHire";
  const title = `${job.title} at ${companyName} | NextHire`;
  const description = job.description.replace(/\s+/g, " ").slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/jobs/${job.id}` },
    openGraph: { title, description, url: `/jobs/${job.id}`, type: "website" },
    robots: job.status === "ACTIVE" ? undefined : { index: false },
  };
}

export default async function JobLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { id: string };
}) {
  const job = await getJob(params.id);

  // Google Jobs structured data, only for positions that are open.
  const jsonLd =
    job && job.status === "ACTIVE"
      ? {
          "@context": "https://schema.org",
          "@type": "JobPosting",
          title: job.title,
          description: job.description,
          datePosted: job.createdAt.toISOString(),
          employmentType: job.employmentType,
          hiringOrganization: {
            "@type": "Organization",
            name: job.company?.name,
            ...(job.company?.website ? { sameAs: job.company.website } : {}),
            ...(job.company?.logo ? { logo: job.company.logo } : {}),
          },
          ...(job.isRemote
            ? { jobLocationType: "TELECOMMUTE", applicantLocationRequirements: { "@type": "Country", name: job.country || "Worldwide" } }
            : {
                jobLocation: {
                  "@type": "Place",
                  address: { "@type": "PostalAddress", addressLocality: job.location, addressCountry: job.country },
                },
              }),
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: "USD",
            value: { "@type": "QuantitativeValue", minValue: job.salaryMin, maxValue: job.salaryMax, unitText: "YEAR" },
          },
        }
      : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      )}
      {children}
    </>
  );
}
