// Angka -> kata dalam bahasa Indonesia, untuk baris "Terbilang" di kwitansi.
// 1.250.000 -> "satu juta dua ratus lima puluh ribu"
// Ditulis rekursif: setiap tingkat (ribu, juta, miliar) memanggil dirinya untuk sisa angkanya.

const ONES = [
  "", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan",
  "sepuluh", "sebelas",
];

function words(n: number): string {
  if (n < 12) return ONES[n];
  if (n < 20) return `${ONES[n - 10]} belas`;
  if (n < 100) return join(`${ONES[Math.floor(n / 10)]} puluh`, words(n % 10));
  if (n < 200) return join("seratus", words(n - 100));
  if (n < 1000) return join(`${ONES[Math.floor(n / 100)]} ratus`, words(n % 100));
  if (n < 2000) return join("seribu", words(n - 1000));
  if (n < 1_000_000) return join(`${words(Math.floor(n / 1000))} ribu`, words(n % 1000));
  if (n < 1_000_000_000) return join(`${words(Math.floor(n / 1_000_000))} juta`, words(n % 1_000_000));
  return join(`${words(Math.floor(n / 1_000_000_000))} miliar`, words(n % 1_000_000_000));
}

function join(head: string, tail: string) {
  return tail ? `${head} ${tail}` : head;
}

export function terbilang(n: number): string {
  if (!Number.isInteger(n) || n < 0) throw new Error("terbilang hanya untuk bilangan bulat >= 0");
  return n === 0 ? "nol" : words(n);
}

export function terbilangRupiah(n: number): string {
  const text = terbilang(n);
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} rupiah`;
}
