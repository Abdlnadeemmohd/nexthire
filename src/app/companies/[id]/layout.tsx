import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  try {
    const company = await prisma.company.findUnique({
      where: { id: params.id },
      select: { name: true, description: true },
    });
    if (company) {
      return {
        title: `${company.name} – Jobs & Company Profile | NextHire`,
        description: company.description.replace(/\s+/g, " ").slice(0, 160),
        alternates: { canonical: `/companies/${params.id}` },
      };
    }
  } catch {}
  return { title: "Company | NextHire" };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
