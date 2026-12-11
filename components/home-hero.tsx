"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { useMarkets } from "./markets-data";
import { goodApr, pct } from "./format";
import dynamic from "next/dynamic";
import type React from "react";

const LetterGlitch = dynamic(() => import("./bg/LetterGlitch"), { ssr: false }) as unknown as React.ComponentType<Record<string, unknown>>;

const spring = { type: "spring" as const, stiffness: 260, damping: 28 };
const rise = { hidden: { opacity: 0, y: 14 }, show: (i = 0) => ({ opacity: 1, y: 0, transition: { ...spring, delay: i * 0.06 } }) };

export function HomeHero() {
  const { markets } = useMarkets();
  const live = markets.filter((m) => goodApr(m) != null && m.bidDepthUsdc > 0).sort((a, b) => (goodApr(a) as number) - (goodApr(b) as number));
  const best = live[0];
  return (
    <section className="hero">
      <div className="aura"><LetterGlitch glitchColors={["#1554F0", "#6E9DFF", "#0A2A8F"]} baseColor="#3D6FE8" characters="01~[]{}/\\|=+*#%$.:" fontSize={14} baseOpacity={0.42} glitchAmount={0.7} speed={0.8} flow={0.6} centerFade={0.5} intro={false} backgroundColor="#000000" /></div>
      <div className="heroin">
        <motion.h1 variants={rise} initial="hidden" animate="show" custom={0}>Fixed rates on your stocks.</motion.h1>
        <motion.p className="lede" variants={rise} initial="hidden" animate="show" custom={1}>
          Borrow USDC against Coinbase stock tokens on Base{best ? <>, from <b className="num">{pct(goodApr(best) as number)}</b> a year</> : null}. The rate and the repay date are locked before you sign.
        </motion.p>
        <motion.div className="row" variants={rise} initial="hidden" animate="show" custom={2}>
          <Link className="btn blue" href={best ? `/markets/${best.symbol}?term=${best.maturity}&side=borrow` : "#markets"}>Borrow USDC</Link>
          <Link className="btn" href={best ? `/markets/${best.symbol}?term=${best.maturity}&side=lend` : "#markets"}>Lend USDC</Link>
        </motion.div>
      </div>
    </section>
  );
}
