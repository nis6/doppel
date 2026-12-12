import { ChevronDown, MapPin, X } from "lucide-react";
import { useId, useRef, useState } from "react";

const isoCountryCodes = (
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ " +
  "CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR " +
  "GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP " +
  "KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU " +
  "MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW " +
  "SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ " +
  "UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW"
).split(" ");
const countryNames = new Intl.DisplayNames("en", { type: "region" });
const allCountries = isoCountryCodes.map((code) => ({ code, name: countryNames.of(code) ?? code }))
  .sort((a, b) => a.name.localeCompare(b.name, "en"));
const normalize = (value: string) => value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();
const maxRegions = 30;

export function RegionFilter({ countries, regions, onApply }: {
  countries: { code: string; name: string }[];
  regions: string[];
  onApply: (regions: string[]) => void;
}) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const available = [...countries, ...allCountries.filter(({ code }) => !countries.some((item) => item.code === code))];
  const term = normalize(query);
  const options = available.filter(({ code, name }) => !regions.includes(code)
    && (normalize(name).includes(term) || normalize(code) === term))
    .sort((a, b) => Number(normalize(b.code) === term) - Number(normalize(a.code) === term));
  const expanded = open && regions.length < maxRegions;
  const selectedIndex = active < 0 && term ? 0 : active;

  function close() {
    setOpen(false);
    setActive(-1);
    setQuery("");
  }

  function add(code: string) {
    close();
    onApply([...regions, code]);
  }

  function remove(code: string) {
    field.current?.focus();
    onApply(regions.filter((region) => region !== code));
  }

  return <div className="region-filter" onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) close();
  }}>
    <label htmlFor={id}>Where should I look?</label>
    <div className="region-control">
      <MapPin size={16} aria-hidden="true" />
      <div className="region-values">
        {regions.map((code) => {
          const name = available.find((country) => country.code === code)?.name ?? code;
          return <button key={code} type="button" className="region-chip" aria-label={`Remove ${name}`}
            onClick={() => remove(code)}>{name}<X size={12} aria-hidden="true" /></button>;
        })}
        <input id={id} ref={field} role="combobox" aria-autocomplete="list" aria-expanded={expanded}
          aria-controls={expanded ? `${id}-options` : undefined} aria-describedby={`${id}-hint`}
          aria-activedescendant={expanded && options[selectedIndex] ? `${id}-${options[selectedIndex].code}` : undefined}
          autoComplete="off" value={query} placeholder={regions.length ? "Add a country" : "Anywhere — or type a country"}
          onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onChange={(event) => {
            setQuery(event.target.value); setOpen(true); setActive(-1);
          }} onKeyDown={(event) => {
            if (event.key === "Escape" && expanded) {
              event.preventDefault();
              close();
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              setOpen(true);
              const next = selectedIndex < 0 || !expanded ? event.key === "ArrowDown" ? 0 : options.length - 1
                : Math.max(0, Math.min(options.length - 1, selectedIndex + (event.key === "ArrowDown" ? 1 : -1)));
              setActive(options.length ? next : -1);
              if (options[next]) requestAnimationFrame(() => document.getElementById(`${id}-${options[next].code}`)
                ?.scrollIntoView({ block: "nearest" }));
            } else if (event.key === "Enter") {
              event.preventDefault();
              if (expanded && options[selectedIndex]) add(options[selectedIndex].code);
            } else if (event.key === "Backspace" && !query && regions.length) {
              event.preventDefault();
              remove(regions[regions.length - 1]);
            }
          }} />
      </div>
      <ChevronDown size={15} aria-hidden="true" />
    </div>
    {expanded && <div className="region-options">
      <ul id={`${id}-options`} role="listbox" aria-label="Countries">
        {options.map(({ code, name }, index) => <li key={code} id={`${id}-${code}`} role="option"
          aria-selected={selectedIndex === index} onMouseDown={(event) => event.preventDefault()}
          onClick={() => add(code)}>{name}</li>)}
      </ul>
      {!options.length && <p role="status">No countries found</p>}
    </div>}
    <p className="region-hint" id={`${id}-hint`}>{regions.length >= maxRegions
      ? "Remove a country to add another." : "Prioritizes local clips and place mentions."}</p>
  </div>;
}
