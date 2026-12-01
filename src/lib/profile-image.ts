export async function prepareProfileImage(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("Escolha uma imagem JPG, PNG ou WebP.");
  if (file.size > 5 * 1024 * 1024)
    throw new Error("A imagem deve ter no máximo 5 MB.");
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 40000000)
      throw new Error("Escolha uma imagem de até 40 megapixels.");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 384;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Não foi possível preparar a imagem.");
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    context.fillStyle = "#f0f5f1";
    context.fillRect(0, 0, 384, 384);
    context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, 384, 384);
    // Re-encode pixels only: do not persist the original file or its metadata.
    return canvas.toDataURL("image/jpeg", 0.86);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Escolha")) throw error;
    throw new Error("Não foi possível abrir esta imagem. Tente outro arquivo.");
  } finally { URL.revokeObjectURL(source); }
}
