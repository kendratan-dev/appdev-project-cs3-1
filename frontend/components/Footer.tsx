export default function Footer() {
  return (
    <footer className="w-full bg-[#FFF7FA]/95 backdrop-blur-md border-t border-[#F5D5E2] font-sans">
      <div className="w-full px-4 sm:px-8 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <p className="text-sm sm:text-base font-bold text-[#2B1422]">
          Kendra Shanice R. Tan{" "}
          <span className="text-[#8E5A71]">·</span>{" "}
          <span className="text-[#6D3F54]">BSCS 3-1</span>
        </p>

        <p className="text-sm sm:text-base font-bold text-[#7D4960]">
          Midterm &amp; Final Project · ADET 1
        </p>
      </div>
    </footer>
  );
}