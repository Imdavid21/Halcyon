import { Suspense } from "react";
import { Page } from "../../components/motion";
import { BorrowForm } from "../../components/borrow-form";
export const metadata = { title: "Borrow | Halcyon" };
export default function Borrow() {
  return (
    <Page>
      <h1 style={{ fontSize: "clamp(32px,5vw,48px)" }}>Borrow USDC</h1>
      <p className="lede">Lock a stock token, take the best fixed fee, and repay on Monday.</p>
      <Suspense><BorrowForm /></Suspense>
    </Page>
  );
}
