import Markdown from "react-markdown";

// react-markdown কাঁচা HTML দেখায় না, তাই লেখায় স্ক্রিপ্ট ঢোকানো যায় না
export function RichText({ children }) {
  return (
    <div className="prose prose-neutral max-w-none [&>:first-child]:mt-0 prose-headings:mt-8 prose-headings:mb-2 prose-headings:text-lg prose-headings:font-bold prose-a:text-primary prose-li:my-1">
      <Markdown>{children}</Markdown>
    </div>
  );
}
