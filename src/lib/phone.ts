// Nomor HP ditulis orang dengan banyak cara: "0812-3456-789", "+62 812 3456 789", "812 3456789".
// WhatsApp (wa.me) hanya mau satu bentuk: kode negara tanpa tanda plus, misalnya 628123456789.
// Fungsi ini menyeragamkannya. Hasil null = bukan nomor HP yang masuk akal.

export function normalizePhone(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith("8")) digits = `62${digits}`;
  if (!/^\d{9,15}$/.test(digits)) return null;
  return digits;
}

// 628123456789 -> "0812-3456-789", supaya mudah dibaca di layar.
export function formatPhone(normalized: string): string {
  const local = normalized.startsWith("62") ? `0${normalized.slice(2)}` : normalized;
  return local.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
}

export function whatsappLink(text: string, phone?: string | null): string {
  const target = phone ? `/${phone}` : "/";
  return `https://wa.me${target}?text=${encodeURIComponent(text)}`;
}
