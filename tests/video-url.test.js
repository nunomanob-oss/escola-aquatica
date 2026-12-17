import { describe, expect, it } from "vitest";
import { videoSource } from "@/lib/video-url";

describe("vídeo do exercício (M1)", () => {
  it("YouTube passa a iframe youtube-nocookie", () => {
    const want = { kind: "iframe", src: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ" };
    expect(videoSource("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toEqual(want);
    expect(videoSource("https://youtu.be/dQw4w9WgXcQ")).toEqual(want);
    expect(videoSource("https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=10")).toEqual(want);
    expect(videoSource("https://www.youtube.com/embed/dQw4w9WgXcQ")).toEqual(want);
    expect(videoSource("https://www.youtube.com/shorts/dQw4w9WgXcQ")).toEqual(want);
  });

  it("Vimeo passa a iframe player.vimeo.com", () => {
    const want = { kind: "iframe", src: "https://player.vimeo.com/video/123456" };
    expect(videoSource("https://vimeo.com/123456")).toEqual(want);
    expect(videoSource("https://player.vimeo.com/video/123456")).toEqual(want);
  });

  it("ficheiro de vídeo https ou da própria app passa a <video>", () => {
    expect(videoSource("https://cdn.clube.pt/v/costas.mp4")).toEqual({ kind: "video", src: "https://cdn.clube.pt/v/costas.mp4" });
    expect(videoSource("/videos/costas.webm")).toEqual({ kind: "video", src: "/videos/costas.webm" });
  });

  it("recusa sites que só fingem ser o YouTube e esquemas perigosos", () => {
    expect(videoSource("https://evil.com/youtube.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(videoSource("https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(videoSource("javascript:alert(1)")).toBeNull();
    expect(videoSource("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(videoSource("http://cdn.clube.pt/v.mp4")).toBeNull();
    expect(videoSource("//evil.com/v.mp4")).toBeNull();
    expect(videoSource("https://evil.com/pagina")).toBeNull();
    expect(videoSource("")).toBeNull();
    expect(videoSource(null)).toBeNull();
  });
});
