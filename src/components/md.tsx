import Markdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

/** Renders Markdown and maths. Images are left out so a post cannot load files from elsewhere. */
export function Md({ children, inline = false }: { children: string; inline?: boolean }) {
  const body = (
    <Markdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
      disallowedElements={["img"]}
      components={{
        a: ({ href, children: label }) => <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc">{label}</a>,
        ...(inline ? { p: ({ children: text }) => <>{text}</> } : {}),
      }}
    >
      {children}
    </Markdown>
  );
  return inline ? <span>{body}</span> : <div className="prose-esg">{body}</div>;
}
