import { describe, expect, it } from "vitest";
import { evaluate, display, referencedCells, SheetError } from "../../src/lib/sheet";
import { shopGrid } from "../../src/data/sheets";

const g = shopGrid(true);
const ev = (f: string) => display(evaluate(f, g));
const err = (f: string) => { const v = evaluate(f, g); return v instanceof SheetError ? v.code : `not an error: ${display(v)}`; };

describe("formula engine basics", () => {
  it("arithmetic and precedence", () => {
    expect(ev("=1+2*3")).toBe("7");
    expect(ev("=(1+2)*3")).toBe("9");
    expect(ev("=2^3")).toBe("8");
    expect(ev("=-D2+10")).toBe("-110");
  });
  it("cell references and text", () => {
    expect(ev("=D2*0.1")).toBe("12");
    expect(ev('=B2&" - "&C2')).toBe("New York - Coffee");
    expect(ev("=D2>100")).toBe("TRUE");
    expect(ev("hello")).toBe("hello");
    expect(ev("42")).toBe("42");
  });
  it("is case-insensitive and accepts $ in refs", () => {
    expect(ev("=sum(d2:d9)")).toBe("670");
    expect(ev("=SUM($D$2:$D$9)")).toBe("670");
  });
  it("lists referenced cells", () => {
    expect(referencedCells("=SUM(D2:D4)+A1")).toEqual(["D2", "D3", "D4", "A1"]);
  });
});

describe("functions on Maya's data (numbers quoted in lessons)", () => {
  it("SUM, AVERAGE, MIN, MAX, COUNT, COUNTA", () => {
    expect(ev("=SUM(D2:D9)")).toBe("670");
    expect(ev("=AVERAGE(D2:D9)")).toBe("83.75");
    expect(ev("=MIN(D2:D9)")).toBe("40");
    expect(ev("=MAX(D2:D9)")).toBe("160");
    expect(ev("=COUNT(D2:D9)")).toBe("8");
    expect(ev("=COUNT(B2:B9)")).toBe("0");
    expect(ev("=COUNTA(B2:B9)")).toBe("8");
    expect(ev("=ROUND(AVERAGE(D2:D9),0)")).toBe("84");
  });
  it("COUNTIF / SUMIF / AVERAGEIF", () => {
    expect(ev('=COUNTIF(B2:B9,"London")')).toBe("3");
    expect(ev('=COUNTIF(D2:D9,">100")')).toBe("2");
    expect(ev('=COUNTIF(C2:C9,"<>Tea")')).toBe("5");
    expect(ev('=SUMIF(B2:B9,"London",D2:D9)')).toBe("290");
    expect(ev('=SUMIF(C2:C9,"Coffee",D2:D9)')).toBe("460");
    expect(ev('=SUMIF(D2:D9,">=90")')).toBe("370");
    expect(ev('=AVERAGEIF(C2:C9,"Tea",D2:D9)')).toBe("70");
  });
  it("IF", () => {
    expect(ev('=IF(D2>100,"big","small")')).toBe("big");
    expect(ev('=IF(D3>100,"big","small")')).toBe("small");
  });
  it("XLOOKUP and VLOOKUP", () => {
    expect(ev("=XLOOKUP(B2,F2:F5,G2:G5)")).toBe("USA");
    expect(ev('=XLOOKUP("Tokyo",F2:F5,G2:G5)')).toBe("Japan");
    expect(ev('=XLOOKUP("Rome",F2:F5,G2:G5,"not found")')).toBe("not found");
    expect(err('=XLOOKUP("Rome",F2:F5,G2:G5)')).toBe("#N/A");
    expect(ev("=VLOOKUP(B3,F2:G5,2,FALSE)")).toBe("UK");
    expect(err("=VLOOKUP(B3,F2:G5,2)")).toBe("#N/A");
  });
});

describe("errors", () => {
  it("returns spreadsheet error codes", () => {
    expect(err("=SUMM(D2:D9)")).toBe("#NAME?");
    expect(err("=B2+1")).toBe("#VALUE!");
    expect(err("=D2/0")).toBe("#DIV/0!");
    expect(err("=D2/Z99")).toBe("#DIV/0!");
    expect(err("=SUM(D2:D9")).toBe("#ERROR!");
    expect(err("=London")).toBe("#NAME?");
    expect(err("=D2:D9")).toBe("#VALUE!");
  });
  it("detects circular references", () => {
    expect(display(evaluate("=A1+1", { A1: "=B1", B1: "=A1" }))).toBe("#ERROR!");
  });
});
