import { describe, expect, it } from "vitest";
import { highlight } from "../../src/lib/highlight";

describe("highlight", () => {
  it("marks SQL keywords, functions, strings and numbers", () => {
    const html = highlight("SELECT SUM(amount) FROM t WHERE city = 'Tokyo' AND n > 150");
    expect(html).toContain('<span class="tk-kw">SELECT</span>');
    expect(html).toContain('<span class="tk-fn">SUM</span>(');
    expect(html).toContain("<span class=\"tk-str\">'Tokyo'</span>");
    expect(html).toContain('<span class="tk-num">150</span>');
  });

  it("escapes HTML so code can't inject markup", () => {
    const html = highlight("SELECT '<script>' AS x, a < b");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("a &lt; b");
  });

  it("treats -- as a comment in SQL but # as a comment in Python", () => {
    expect(highlight("-- note", "sql")).toContain("tk-cm");
    expect(highlight("# note", "python")).toContain("tk-cm");
    expect(highlight("# note", "sql")).not.toContain("tk-cm");
  });
});
