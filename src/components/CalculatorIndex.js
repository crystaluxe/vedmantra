"use client";
import RouteLink from "@/components/RouteLink";
import { useState } from "react";
import {
  FiSearch,
  FiArrowUpRight,
  FiCompass,
  FiHeart,
  FiSun,
  FiGrid,
  FiCalendar,
  FiX,
} from "react-icons/fi";
import { groups, tools } from "@/lib/calculator-list.mjs";
import { SunSeal } from "./SolarArt";
import "./vedic.css";
const icons = [FiCompass, FiSun, FiHeart, FiGrid, FiCalendar];
export default function CalculatorIndex() {
  const [filter, setFilter] = useState("All"),
    [query, setQuery] = useState("");
  const matches = tools.filter(
    (t) =>
      (filter === "All" || filter === t.group) &&
      [
        t.title,
        t.slug.replaceAll("-", " "),
        t.description,
        t.group,
        "calculator",
      ]
        .join(" ")
        .toLowerCase()
        .includes(
          query
            .toLowerCase()
            .replace(/\s+calculator$/, "")
            .trim(),
        ),
  );
  return (
    <main className="vedic directory">
      <div className="vedic-wrap">
        <div className="vedic-banner">
          <SunSeal />
          <small>VEDMANTRA · {tools.length} FREE TOOLS</small>
          <h1>Astrology calculators</h1>
          <p>
            Explore your birth chart, compare names or look up a planetary
            transit.
          </p>
          <label className="calc-find">
            <FiSearch />
            <input
              type="search"
              aria-label="Search calculators"
              placeholder="Search by name or topic"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        <div className="calc-filters">
          {["All", ...groups].map((name) => (
            <button
              key={name}
              aria-pressed={filter === name}
              onClick={() => setFilter(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <div aria-live="polite" className="sr-only">
          {matches.length} {matches.length === 1 ? "result" : "results"}
        </div>
        {!matches.length && (
          <button
            className="print"
            onClick={() => {
              setFilter("All");
              setQuery("");
            }}
          >
            No results · Clear filters <FiX />
          </button>
        )}
        {groups.map((group, i) => {
          const subset = matches.filter((t) => t.group === group),
            Icon = icons[i];
          if (!subset.length) return null;
          return (
            <div key={group} className="calc-family">
              <h2>
                <Icon />
                {group}
              </h2>
              <div>
                {subset.map((t) => (
                  <RouteLink key={t.slug} href={"/calculators/" + t.slug}>
                    <FiArrowUpRight />
                    <h3>{t.title}</h3>
                    <p>{t.description}</p>
                  </RouteLink>
                ))}
              </div>
            </div>
          );
        })}
        <nav aria-label="More tools">
          <RouteLink href="/kundli">Free Kundli</RouteLink>
          <RouteLink href="/kundli-matching">Kundli matching</RouteLink>
          <RouteLink href="/panchang">Panchang</RouteLink>
        </nav>
      </div>
    </main>
  );
}
