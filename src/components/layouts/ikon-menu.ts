// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import {
  ArrowLeftRight,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  MapPin,
  Package,
  Settings,
  Tags,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { NamaIkon } from "@/lib/navigasi";

export const IKON: Record<NamaIkon, LucideIcon> = {
  dashboard: LayoutDashboard,
  aset: Package,
  kategori: Tags,
  lokasi: MapPin,
  peminjaman: ArrowLeftRight,
  persetujuan: ClipboardCheck,
  pemeliharaan: Wrench,
  laporan: FileText,
  pengguna: Users,
  pengaturan: Settings,
};
