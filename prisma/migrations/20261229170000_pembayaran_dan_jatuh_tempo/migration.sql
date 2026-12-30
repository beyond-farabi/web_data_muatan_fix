-- Migrasi ini ditulis tangan, bukan hasil `prisma migrate dev` mentah.
-- Alasannya: ada DATA yang harus dipindahkan, bukan cuma struktur.
-- Prisma hanya tahu "hapus kolom paidAt". Kalau dibiarkan, informasi
-- catatan mana yang sudah lunas akan hilang. Jadi urutannya:
--   1. buat tabel Payment
--   2. salin setiap catatan yang lunas menjadi satu pembayaran penuh
--   3. baru hapus kolom paidAt

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "businessAddress" TEXT,
ADD COLUMN     "businessName" TEXT,
ADD COLUMN     "businessPhone" TEXT,
ADD COLUMN     "reminderTemplate" TEXT;

-- AlterTable
ALTER TABLE "Shipment" ADD COLUMN     "dueDate" TIMESTAMP(3),
ADD COLUMN     "ownerPhone" TEXT;

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "shipmentId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "paidOn" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Payment_shipmentId_idx" ON "Payment"("shipmentId");

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_shipmentId_fkey" FOREIGN KEY ("shipmentId") REFERENCES "Shipment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Pindahkan data: setiap catatan yang dulu ditandai lunas menjadi satu pembayaran penuh
-- pada tanggal ia ditandai lunas. Perkalian dihitung sebagai bigint supaya kalau
-- hasilnya melebihi batas INTEGER, migrasi berhenti dengan error, bukan menyimpan angka salah.
INSERT INTO "Payment" ("id", "shipmentId", "amount", "paidOn", "note")
SELECT
    'mig_' || "id",
    "id",
    ("quantity"::bigint * "pricePerUnit")::integer,
    -- tanggal menurut WIB, bukan UTC: lunas jam 06.00 WIB = 23.00 UTC hari sebelumnya
    date_trunc('day', ("paidAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta'),
    'Dipindahkan dari status lunas lama'
FROM "Shipment"
WHERE "paidAt" IS NOT NULL;

-- AlterTable
ALTER TABLE "Shipment" DROP COLUMN "paidAt";
