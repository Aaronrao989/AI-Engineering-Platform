/** Light markdown -> HTML for chat. Escapes ALL HTML first, so model output can never inject markup. */

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function formatMarkdown(text: string): string {
  return escapeHtml(text)
    .replace(/```(\w*)\n([\s\S]*?)```/g, (_m, _lang, code) =>
      `<pre class="code-block-body chat-code"><code>${code.trim()}</code></pre>`
    )
    .replace(/`([^`\n]+)`/g, "<code>$1</code>")
    .replace(/^#{1,6} +(.+)$/gm, "<strong>$1</strong>")
    .replace(/^\s*[-*] +/gm, "• ")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br/>");
}
