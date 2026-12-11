import Link from "next/link";
export default function NotFound() {
  return (
    <div style={{ padding: "60px 0" }}>
      <h1 style={{ fontSize: 40 }}>That page does not exist</h1>
      <p className="lede">Head back to the markets and pick a stock.</p>
      <Link className="btn" href="/markets">View markets</Link>
    </div>
  );
}
