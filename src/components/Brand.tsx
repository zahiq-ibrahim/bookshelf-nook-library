import { Library } from "lucide-react";

export function Brand() {
  return (
    <span className="brand">
      <Library className="brand__mark" size={24} strokeWidth={1.65} aria-hidden />
      Bookshelf
    </span>
  );
}
