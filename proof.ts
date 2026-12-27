// Each A4 page is a raster proof. No user strings enter the PDF grammar.
export function proofPDF(images) {
  const parts = [],
    offsets = [0],
    utf = new TextEncoder();
  let pos = 0;
  const write = (v) => {
    const b = typeof v === "string" ? utf.encode(v) : v;
    parts.push(b);
    pos += b.length;
  };
  function obj(body, data?) {
    offsets.push(pos);
    write(
      offsets.length -
        1 +
        " 0 obj\n<<" +
        body +
        (data ? " /Length " + data.length : "") +
        ">>\n",
    );
    if (data) {
      write("stream\n");
      write(data);
      write("\nendstream\n");
    }
    write("endobj\n");
  }
  write("%PDF-1.4\n");
  obj("/Type /Catalog /Pages 2 0 R");
  obj(
    "/Type /Pages /Count " +
      images.length +
      " /Kids [" +
      images.map((_, i) => 3 + i * 3 + " 0 R").join(" ") +
      "]",
  );
  images.forEach((bytes, i) => {
    const id = 3 + i * 3;
    obj(
      "/Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents " +
        (id + 1) +
        " 0 R /Resources << /XObject << /Sheet " +
        (id + 2) +
        " 0 R >> >>",
    );
    obj("", utf.encode("q 595 0 0 842 0 0 cm /Sheet Do Q"));
    obj(
      "/Type /XObject /Subtype /Image /Width 1190 /Height 1684 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode",
      bytes,
    );
  });
  const position = pos;
  write("xref\n0 " + offsets.length + "\n0000000000 65535 f \n");
  offsets
    .slice(1)
    .forEach((x) => write(String(x).padStart(10, "0") + " 00000 n \n"));
  write(
    "trailer\n<< /Size " +
      offsets.length +
      " /Root 1 0 R >>\nstartxref\n" +
      position +
      "\n%%EOF\n",
  );
  const file = new Uint8Array(pos);
  let at = 0;
  for (const b of parts) {
    file.set(b, at);
    at += b.length;
  }
  return file;
}
export async function storyboardPDF(p, plan, frame, stamp) {
  const pages = [],
    shots = [];
  plan.forEach((s, i) => {
    if (s.lane) return;
    const label = p.items[i].scene;
    const prev = shots.at(-1);
    if (prev && label && label === prev.label)
      prev.end = Math.max(prev.end, s.end);
    else
      shots.push({ label, start: s.start, end: s.end, name: p.items[i].name });
  });
  if (!shots.length) throw Error("Add a drawing on the base track.");
  const sheet = document.createElement("canvas");
  sheet.width = 1190;
  sheet.height = 1684;
  const ctx = sheet.getContext("2d");
  for (let i = 0; i < shots.length; i++) {
    const y = 160 + (i % 3) * 484;
    const { label, name, start, end } = shots[i];
    if (i % 3 === 0) {
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 1190, 1684);
      ctx.fillStyle = "#0c7772";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(
        "INKTRAIL    /    STORYBOARD                                           " +
          (pages.length + 1) +
          "  /  " +
          Math.ceil(shots.length / 3),
        65,
        68,
      );
      ctx.fillStyle = "#192743";
      ctx.font = "bold 40px sans-serif";
      ctx.fillText(p.name, 65, 125, 1010);
    }
    const image = await frame(
      Math.max(start, end - 1 / p.fps),
      i,
      shots.length,
    );
    if (!image) return null;
    const scale = Math.min(676 / image.width, 416 / image.height);
    ctx.fillStyle = "#eff4f6";
    ctx.fillRect(64, y, 680, 420);
    ctx.drawImage(
      image,
      404 - (image.width * scale) / 2,
      y + 210 - (image.height * scale) / 2,
      image.width * scale,
      image.height * scale,
    );
    ctx.fillStyle = "#0c7772";
    ctx.font = "bold 25px sans-serif";
    ctx.fillText(
      String(i + 1).padStart(2, "0") + "   " + (label || name),
      778,
      y + 40,
      350,
    );
    ctx.fillStyle = "#192743";
    ctx.font = "22px sans-serif";
    ctx.fillText(stamp(start) + " – " + stamp(end), 778, y + 90, 344);
    ctx.strokeStyle = "#adc2ca";
    ctx.beginPath();
    for (let n = 155; n <= 410; n += 50) {
      ctx.moveTo(778, y + n);
      ctx.lineTo(1120, y + n);
    }
    ctx.stroke();
    if (i % 3 === 2 || i === shots.length - 1)
      pages.push(
        Uint8Array.fromBase64(
          sheet.toDataURL("image/jpeg", 0.93).split(",")[1],
        ),
      );
  }
  return proofPDF(pages);
}
