// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/** Kerangka pemuatan yang bergerak halus, menggantikan tulisan "Memuat". */
export default function Memuat() {
  return (
    <div role="status" aria-label="Memuat halaman" className="animate-muncul space-y-6">
      <div className="space-y-2">
        <div className="kerangka h-8 w-56 rounded-xl" />
        <div className="kerangka h-4 w-80 max-w-full rounded-lg" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="kerangka h-[94px] rounded-2xl" />
        ))}
      </div>
      <div className="kerangka h-72 rounded-2xl" />
    </div>
  );
}
