import assert from "node:assert/strict";
import test from "node:test";
import { cleanRssDescription } from "./rss-description.ts";

test("RSS 설명의 태그와 엔티티를 정리한다", () => {
  assert.equal(cleanRssDescription('<p>하나&nbsp; &amp; 둘</p><p>&lt;태그&gt; &quot;인용&quot; &#39; &#x27; &#65; &#x1F600;</p>'), `하나 & 둘 <태그> "인용" ' ' A 😀`);
  assert.equal(cleanRssDescription("  a\n b &#99999999; &unknown; "), "a b &#99999999; &unknown;");
});
