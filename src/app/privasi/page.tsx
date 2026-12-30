import Link from "next/link";

export const metadata = { title: "Kebijakan privasi | Papan Muatan" };

// Isi email pengelola di sini sebelum aplikasi dipakai orang lain.
const CONTACT_EMAIL: string | null = null;
const UPDATED = "30 Desember 2026";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 pb-20 pt-10 sm:px-6">
      <Link href="/" className="font-display text-xl font-semibold">
        Papan Muatan
      </Link>

      <h1 className="mt-10 font-display text-3xl font-semibold leading-tight">Kebijakan privasi</h1>
      <p className="mt-2 text-sm text-muted">Diperbarui {UPDATED}</p>

      <div className="mt-8 space-y-8 leading-relaxed">
        <Block title="Data yang kami simpan">
          <ul className="list-disc space-y-1 pl-5">
            <li>Akun: nama, email, dan sandi Anda. Sandi disimpan dalam bentuk acak (hash) yang tidak bisa dibaca siapa pun, termasuk kami.</li>
            <li>Profil usaha yang Anda isi: nama usaha, nomor HP, dan alamat.</li>
            <li>Catatan pengiriman dan pembayaran yang Anda tulis, termasuk nama dan nomor WhatsApp pemilik barang bila Anda mengisinya.</li>
          </ul>
        </Block>

        <Block title="Untuk apa data dipakai">
          <p>
            Hanya untuk menjalankan aplikasi: menampilkan catatan Anda, menghitung tagihan, dan membuat nota, kwitansi, serta
            surat jalan. Data tidak dijual, tidak dipakai untuk iklan, dan tidak dibagikan ke pihak lain.
          </p>
        </Block>

        <Block title="Siapa yang bisa melihat">
          <p>
            Hanya Anda, lewat akun Anda. Setiap akun hanya bisa membuka catatannya sendiri. Pengelola aplikasi secara teknis
            punya akses ke database untuk perawatan, dan tidak membuka isinya tanpa alasan yang jelas.
          </p>
        </Block>

        <Block title="Pesan WhatsApp dan dokumen">
          <p>
            Pesan pengingat dikirim lewat aplikasi WhatsApp di perangkat Anda sendiri. Kami tidak mengirim pesan atas nama Anda
            dan tidak menyimpan isi percakapan.
          </p>
        </Block>

        <Block title="Cookie">
          <p>
            Kami memakai cookie untuk menjaga Anda tetap masuk dan mengingat pilihan tampilan (ukuran huruf dan tema). Tidak ada
            cookie pelacak atau iklan.
          </p>
        </Block>

        <Block title="Hak Anda">
          <p>
            Anda bisa mengunduh seluruh data Anda kapan saja dari menu Pengaturan, mengubah atau menghapus setiap catatan, dan
            meminta akun beserta seluruh datanya dihapus.{" "}
            {CONTACT_EMAIL ? (
              <>
                Hubungi <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4">{CONTACT_EMAIL}</a>.
              </>
            ) : (
              "Hubungi pengelola yang memberi Anda akses ke aplikasi ini."
            )}
          </p>
        </Block>
      </div>
    </main>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <div className="mt-2 text-[0.95rem] text-ink/90">{children}</div>
    </section>
  );
}
