"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { EnquiryForm } from "./EnquiryForm";

/** Request-a-quote form that preselects ?interest=… from the URL (read in the browser, so it works on a static host). */
export function QuoteForm({ interests }: { interests: string[] }) {
  return (
    <Suspense fallback={<EnquiryForm type="quote" interests={interests} />}>
      <WithInterest interests={interests} />
    </Suspense>
  );
}

function WithInterest({ interests }: { interests: string[] }) {
  const interest = useSearchParams().get("interest")?.slice(0, 200) ?? "";
  // key remounts the form so the preselected option follows the URL
  return <EnquiryForm key={interest} type="quote" interests={interests} defaultInterest={interest} />;
}
