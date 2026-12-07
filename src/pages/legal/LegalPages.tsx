/*
 * 14_Admin_CMS.md §25 — Legal Pages (Privacy Policy + Terms of Service).
 * Real pages, settings-driven copy; no external CMS needed.
 */
import { Link } from 'react-router-dom'
import { ArrowRight, FileText, ShieldCheck } from 'lucide-react'
import { useSettings } from '@/context/SettingsContext'

function Shell({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
        <FileText className="size-3.5 text-[#8ab4f8]" aria-hidden="true" />
        Legal · সর্বশেষ আপডেট: {updated}
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">{title}</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-ink-muted">{children}</div>
      <div className="mt-8 border-t border-line/60 pt-4">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8ab4f8] hover:underline">
          <ArrowRight className="size-3.5 rotate-180" aria-hidden="true" /> হোমে ফিরে যান
        </Link>
      </div>
    </div>
  )
}

export function PrivacyPage() {
  const { platformName, contactEmail } = useSettings()
  return (
    <Shell title={`${platformName} — গোপনীয়তা নীতি`} updated="নভেম্বর ২০২৬">
      <p>আমরা {platformName}-এ আপনার ডেটা সংগ্রহ, ব্যবহার ও সুরক্ষা কীভাবে করি তা এখানে বর্ণনা করা হয়েছে।</p>
      <section>
        <h2 className="text-base font-semibold text-ink">যে তথ্য আমরা সংগ্রহ করি</h2>
        <ul className="mt-1 list-disc space-y-1 pl-6">
          <li>অ্যাকাউন্ট নিবন্ধনের সময়: নাম, ইমেইল, ফোন, NID/পাসপোর্ট (যাচাইকরণের জন্য)।</li>
          <li>কনটেন্ট: আপনি পোস্ট, মন্তব্য, লাইক ও প্রফাইল যা আপলোড করেন।</li>
          <li>লোকাল স্টোরেজ: সেশন, সেটিংস ও কার্যকলাপের তালিকা (আপনার ব্রাউজারে)।</li>
          <li>ডিভাইস মেটাডাটা: আপনার ব্রাউজার যে UA স্ট্রিং পাঠায় (IP ঠিকানা সংগ্রহ করা হয় না)।</li>
        </ul>
      </section>
      <section>
        <h2 className="text-base font-semibold text-ink">কীভাবে ব্যবহার করি</h2>
        <ul className="mt-1 list-disc space-y-1 pl-6">
          <li>ভূমিকা-ভিত্তিক অ্যাক্সেস নিয়ন্ত্রণ, মডারেশন ও আউটরিচের জন্য।</li>
          <li>আপনার অনুমোদনের পর — শুধুমাত্র প্ল্যাটফর্ম উন্নয়নে।</li>
          <li>ইমেইল পাঠানো হয় না; সব যোগাযোগ অ্যাপ-ভিত্তিক নোটিফিকেশনে।</li>
        </ul>
      </section>
      <section>
        <h2 className="text-base font-semibold text-ink">শেয়ারিং ও সুরক্ষা</h2>
        <p>KYC ডকুমেন্ট শুধু আপনি ও অনুমোদিত অ্যাডমিন দেখতে পায়। আমরা কখনো ডেটা বিক্রি করি না। অ্যাকাউন্ট মুছলে সকল ব্যক্তিগত ডেটা + সংযুক্ত কনটেন্ট স্থায়ীভাবে মুছে যায় (Recycle Bin দেখুন: Settings → Delete Account)।</p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-ink">আপনার অধিকার</h2>
        <p>অ্যাকাউন্ট ডিলিট করতে পারেন যেকোনো সময়। ডেটা এক্সপোর্ট CSV-তে পাওয়া যায় (/admin/users → Export)। প্রশ্ন থাকলে {contactEmail || 'সাপোর্টে'} লিখুন।</p>
      </section>
      <p className="rounded-control border border-line/60 bg-surface-raised px-4 py-3 text-[12px] leading-relaxed">
        <ShieldCheck className="mr-1 inline size-4 align-text-bottom text-success" aria-hidden="true" />
        এই পৃষ্ঠার বিষয়বস্তু আইনি পরামর্শ নয়। প্ল্যাটফর্ম-বিচারে পরিবর্তন হতে পারে।
      </p>
    </Shell>
  )
}

export function TermsPage() {
  const { platformName, contactEmail } = useSettings()
  return (
    <Shell title={`${platformName} — ব্যবহারের শর্তাবলি`} updated="নভেম্বর ২০২৬">
      <p>{platformName} ব্যবহার করার মাধ্যমে আপনি নিম্নলিখিত শর্তাবলি মেনে নিতে সম্মত হচ্ছেন।</p>
      <section>
        <h2 className="text-base font-semibold text-ink">অ্যাকাউন্ট ও ভূমিকা</h2>
        <ul className="mt-1 list-disc space-y-1 pl-6">
          <li>নিবন্ধন অ্যাডমিন অনুমোদন সাপেক্ষে সক্রিয় হয়; মিথ্যা তথ্য দিলে অ্যাকাউন্ট স্থগিত বা বাতিল হতে পারে।</li>
          <li>ভূমিকা (Admin / Paid Student / User) অ্যাডমিন যেকোনো সময় পরিবর্তন করতে পারেন।</li>
        </ul>
      </section>
      <section>
        <h2 className="text-base font-semibold text-ink">কনটেন্ট দায়িত্ব</h2>
        <ul className="mt-1 list-disc space-y-1 pl-6">
          <li>আপনি যা পোস্ট করেন তার জন্য শুধু আপনি দায়ী। স্প্যাম, হয়রানি, ঘৃণামূলক বা বেআইনি কনটেন্ট নিষিদ্ধ।</li>
          <li>মডারেশনের আওতায় আপত্তিকর কনটেন্ট hidden বা soft-deleted হতে পারে; সব পরিবর্তনের audit লগ সংরক্ষিত থাকে।</li>
          <li>অন্য সদস্যদের সাথে হুমকি বা কটূক্তি করলে সাসপেনশন বা ব্যান প্রযোজ্য।</li>
        </ul>
      </section>
      <section>
        <h2 className="text-base font-semibold text-ink">প্ল্যাটফর্মের সেবা</h2>
        <p>প্ল্যাটফর্ম "as-is" ভিত্তিতে দেওয়া হয়। ডেটা নিরাপত্তা আপনার responsibility — Backup &amp; Restore পেজ দিয়ে নিজেই ব্যাকআপ নিন। সমস্যায় {contactEmail || 'সাপোর্টে'} যোগাযোগ করুন।</p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-ink">পরিবর্তন ও বাতিল</h2>
        <p>শর্তাবলি আইনি প্রক্রিয়ার সাথে তাৎক্ষণিকভাবে পরিবর্তিত হতে পারে; পরিবর্তনের তারিখ নিচের updated কলামে থাকবে। সেবা ব্যবহার চালিয়ে গেলে নতুন শর্ত মেনে নেওয়া হয়েছে বলে গণ্য হবে।</p>
      </section>
    </Shell>
  )
}
