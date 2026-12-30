// Mengambil file dari server lalu:
// - di HP yang mendukung (Android Chrome, Safari iOS): membuka lembar "Bagikan",
//   tempat WhatsApp muncul sebagai pilihan, dengan file PDF terlampir
// - di tempat lain (kebanyakan laptop): mengunduh file
//
// Hasil "shared" | "downloaded" | "cancelled", atau melempar Error berisi pesan untuk pengguna.

export async function shareOrDownload(url: string, fallbackName: string, title: string) {
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error("Tidak bisa terhubung ke server. Periksa koneksi.");
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.message ?? `Gagal membuat dokumen (${response.status})`);
  }

  const name = filenameFrom(response.headers.get("content-disposition")) ?? fallbackName;
  const blob = await response.blob();
  const file = new File([blob], name, { type: blob.type || "application/pdf" });

  if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return "shared" as const;
    } catch (error) {
      // Pengguna menutup lembar bagikan: bukan kegagalan
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled" as const;
      // NotAllowedError dll. (misalnya izin gesture kedaluwarsa): jatuh ke unduhan
    }
  }

  const objectUrl = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = name;
  link.click();
  // beri waktu browser memulai unduhan sebelum alamat sementaranya dibuang
  setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
  return "downloaded" as const;
}

function filenameFrom(header: string | null) {
  const match = header?.match(/filename="([^"]+)"/);
  return match?.[1] ?? null;
}
