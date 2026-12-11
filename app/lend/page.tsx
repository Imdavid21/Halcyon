import { Page } from "../../components/motion";
import { LendForm } from "../../components/lend-form";
export const metadata = { title: "Lend | Halcyon" };
export default function Lend() {
  return (
    <Page>
      <h1 style={{ fontSize: "clamp(32px,5vw,48px)" }}>Lend USDC</h1>
      <p className="lede">Name the weekend fee you want. Borrowers pick the lowest offers first.</p>
      <LendForm />
    </Page>
  );
}
