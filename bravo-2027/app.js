"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // ../../packages/services/src/decimal.ts
  var MONEY_SCALE = 4;
  var QTY_SCALE = 6;
  var DecimalError = class extends Error {
    constructor(code, message) {
      super(message);
      __publicField(this, "code");
      this.name = "DecimalError";
      this.code = code;
    }
  };
  var ZERO = BigInt(0);
  var ONE = BigInt(1);
  var TWO = BigInt(2);
  var TEN = BigInt(10);
  function pow10(exp) {
    if (exp < 0) throw new DecimalError("DECIMAL_INVALID_SCALE", "scale must not be negative");
    let out = ONE;
    for (let i = 0; i < exp; i += 1) out *= TEN;
    return out;
  }
  function numberToPlainString(value, field2) {
    if (!Number.isFinite(value)) {
      throw new DecimalError("DECIMAL_INVALID", `${field2} is not a finite number`);
    }
    const text = String(value);
    if (/[eE]/.test(text)) {
      throw new DecimalError(
        "DECIMAL_EXPONENT",
        `${field2} is written in exponent form; pass a decimal string instead of a float`
      );
    }
    return text;
  }
  function parseDecimal(value, scale, field2 = "value") {
    if (typeof value === "bigint") return value * pow10(scale);
    const text = (typeof value === "number" ? numberToPlainString(value, field2) : value).trim();
    const match = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(text);
    if (!match || match[2] === "" && (match[3] ?? "") === "") {
      throw new DecimalError("DECIMAL_INVALID", `${field2} is not a decimal: ${text}`);
    }
    const negative = match[1] === "-";
    const whole = match[2] === "" ? "0" : match[2];
    let fraction = match[3] ?? "";
    if (fraction.length > scale) {
      const extra = fraction.slice(scale);
      if (!/^0+$/.test(extra)) {
        throw new DecimalError(
          "DECIMAL_TOO_PRECISE",
          `${field2} has ${fraction.length} decimals, the allowed scale is ${scale}`
        );
      }
      fraction = fraction.slice(0, scale);
    }
    const minor = BigInt(whole) * pow10(scale) + BigInt(fraction.padEnd(scale, "0") || "0");
    return negative ? -minor : minor;
  }
  function formatDecimal(minor, scale) {
    const negative = minor < ZERO;
    const abs = negative ? -minor : minor;
    const digits = abs.toString().padStart(scale + 1, "0");
    const whole = digits.slice(0, digits.length - scale);
    const fraction = scale === 0 ? "" : digits.slice(digits.length - scale);
    const body = scale === 0 ? whole : `${whole}.${fraction}`;
    return negative ? `-${body}` : body;
  }
  function sumMinor(values) {
    let total = ZERO;
    for (const value of values) total += value;
    return total;
  }
  function divRound(numerator, denominator) {
    if (denominator === ZERO) throw new DecimalError("DECIMAL_DIVIDE_BY_ZERO", "division by zero");
    const negative = numerator < ZERO !== denominator < ZERO;
    const a = numerator < ZERO ? -numerator : numerator;
    const b = denominator < ZERO ? -denominator : denominator;
    const quotient = a / b;
    const remainder = a % b;
    const rounded = remainder * TWO >= b ? quotient + ONE : quotient;
    return negative ? -rounded : rounded;
  }
  function shift(numerator, exp) {
    if (exp >= 0) return numerator * pow10(exp);
    return divRound(numerator, pow10(-exp));
  }
  function mulScaled(a, aScale, b, bScale, outScale) {
    return shift(a * b, outScale - (aScale + bScale));
  }
  function divScaled(a, aScale, b, bScale, outScale) {
    if (b === ZERO) throw new DecimalError("DECIMAL_DIVIDE_BY_ZERO", "division by zero");
    return divRound(a * pow10(bScale + outScale), b * pow10(aScale));
  }
  function moneyTimesQty(unitCostMinor, qtyMinor) {
    return mulScaled(unitCostMinor, MONEY_SCALE, qtyMinor, QTY_SCALE, MONEY_SCALE);
  }

  // ../../packages/services/src/errors.ts
  var DomainError = class extends Error {
    constructor(code, message, details = {}) {
      super(message);
      __publicField(this, "code");
      __publicField(this, "details");
      this.name = "DomainError";
      this.code = code;
      this.details = details;
    }
  };
  function fail(code, message, details = {}) {
    throw new DomainError(code, message, details);
  }

  // ../../packages/services/src/units.ts
  var UNITS = {
    mg: { code: "mg", dimension: "mass", factorToBase: "0.001" },
    g: { code: "g", dimension: "mass", factorToBase: "1" },
    kg: { code: "kg", dimension: "mass", factorToBase: "1000" },
    t: { code: "t", dimension: "mass", factorToBase: "1000000" },
    ml: { code: "ml", dimension: "volume", factorToBase: "1" },
    cm3: { code: "cm3", dimension: "volume", factorToBase: "1" },
    l: { code: "l", dimension: "volume", factorToBase: "1000" },
    pcs: { code: "pcs", dimension: "count", factorToBase: "1" },
    m: { code: "m", dimension: "length", factorToBase: "1" },
    m2: { code: "m2", dimension: "area", factorToBase: "1" }
  };
  var DENSITY_MISSING_MESSAGE = "\u0627\u0644\u0643\u062B\u0627\u0641\u0629 \u063A\u064A\u0631 \u0645\u0633\u062C\u0644\u0629 \u0644\u0644\u0635\u0646\u0641\u060C \u0633\u062C\u0644\u0647\u0627 \u0627\u0644\u0623\u0648\u0644";
  var QTY_OUTPUT_SCALE = 3;
  var MONEY_OUTPUT_SCALE = 2;
  var COST_OUTPUT_SCALE = 4;
  function unitDefinition(code) {
    const unit = UNITS[code];
    if (!unit) fail("UNKNOWN_UNIT", `\u0648\u062D\u062F\u0629 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641\u0629: ${code}`, { unit: code });
    return unit;
  }
  function toBaseQty(qty2, unit) {
    const definition = unitDefinition(unit);
    const value = parseDecimal(qty2, QTY_SCALE, "qty");
    const factor = parseDecimal(definition.factorToBase, QTY_SCALE, "factor");
    return {
      base: mulScaled(value, QTY_SCALE, factor, QTY_SCALE, QTY_SCALE),
      dimension: definition.dimension
    };
  }
  function fromBaseQty(base, unit) {
    const definition = unitDefinition(unit);
    const factor = parseDecimal(definition.factorToBase, QTY_SCALE, "factor");
    return formatDecimal(divRound(base * BigInt(10) ** BigInt(QTY_SCALE), factor), QTY_SCALE);
  }
  function requireDensity(density, itemId) {
    if (density === null || density === void 0 || density === "") {
      fail("MISSING_DENSITY", DENSITY_MISSING_MESSAGE, { itemId });
    }
    const value = parseDecimal(density, QTY_SCALE, `${itemId}.density`);
    if (value <= BigInt(0)) {
      fail("MISSING_DENSITY", DENSITY_MISSING_MESSAGE, { itemId, density });
    }
    return value;
  }
  function convertQty(input) {
    const from = unitDefinition(input.from);
    const to = unitDefinition(input.to);
    const value = parseDecimal(input.qty, QTY_SCALE, "qty");
    if (from.dimension === to.dimension) {
      const fromFactor2 = parseDecimal(from.factorToBase, QTY_SCALE);
      const toFactor2 = parseDecimal(to.factorToBase, QTY_SCALE);
      const base2 = mulScaled(value, QTY_SCALE, fromFactor2, QTY_SCALE, QTY_SCALE);
      return formatDecimal(divRound(base2 * BigInt(10) ** BigInt(QTY_SCALE), toFactor2), QTY_SCALE);
    }
    const itemId = input.itemId ?? "item";
    const density = requireDensity(input.density, itemId);
    const fromFactor = parseDecimal(from.factorToBase, QTY_SCALE);
    const toFactor = parseDecimal(to.factorToBase, QTY_SCALE);
    const base = mulScaled(value, QTY_SCALE, fromFactor, QTY_SCALE, QTY_SCALE);
    let converted;
    if (from.dimension === "mass" && to.dimension === "volume") {
      converted = divRound(base * BigInt(10) ** BigInt(QTY_SCALE), density);
    } else if (from.dimension === "volume" && to.dimension === "mass") {
      converted = mulScaled(base, QTY_SCALE, density, QTY_SCALE, QTY_SCALE);
    } else {
      fail("UNIT_KIND_NOT_CONVERTIBLE", `\u0645\u0645\u0646\u0648\u0639 \u062A\u062D\u0648\u064A\u0644 ${from.dimension} \u0625\u0644\u0649 ${to.dimension}`, {
        from: from.dimension,
        to: to.dimension
      });
    }
    return formatDecimal(divRound(converted * BigInt(10) ** BigInt(QTY_SCALE), toFactor), QTY_SCALE);
  }
  function roundTo(value, fromScale, toScale) {
    if (toScale >= fromScale) return value * BigInt(10) ** BigInt(toScale - fromScale);
    return divRound(value, BigInt(10) ** BigInt(fromScale - toScale));
  }
  function roundQty(qty2) {
    const minor = parseDecimal(qty2, QTY_SCALE, "qty");
    return formatDecimal(roundTo(minor, QTY_SCALE, QTY_OUTPUT_SCALE), QTY_OUTPUT_SCALE);
  }
  function roundMoney(amount) {
    const minor = parseDecimal(amount, COST_OUTPUT_SCALE, "amount");
    return formatDecimal(roundTo(minor, COST_OUTPUT_SCALE, MONEY_OUTPUT_SCALE), MONEY_OUTPUT_SCALE);
  }
  function roundCost(amount) {
    return formatDecimal(parseDecimal(amount, COST_OUTPUT_SCALE, "amount"), COST_OUTPUT_SCALE);
  }

  // ../../packages/services/src/formulation/scaling.ts
  var PERCENT_TOLERANCE = "0.0001";
  function assertPercentTotal(version, tolerancePct = PERCENT_TOLERANCE) {
    if (version.components.length === 0) {
      fail("PERCENT_MISSING", "\u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629 \u0645\u0646 \u063A\u064A\u0631 \u0645\u0643\u0648\u0646\u0627\u062A", { formulaId: version.formulaId });
    }
    const hundred = parseDecimal("100", QTY_SCALE);
    const tolerance = parseDecimal(tolerancePct, QTY_SCALE, "tolerancePct");
    const upTo = version.components.filter((component) => component.isUpToHundred === true);
    if (upTo.length > 1) {
      fail("PERCENT_TOTAL_OUT_OF_TOLERANCE", "\u0645\u0633\u0645\u0648\u062D \u0628\u0645\u0643\u0648\u0651\u0646 \u0648\u0627\u062D\u062F \u0628\u0633 \xAB\u062D\u062A\u0649 \u0661\u0660\u0660\u066A\xBB", {
        items: upTo.map((component) => component.itemId)
      });
    }
    const parts = version.components.filter((component) => component.isUpToHundred !== true).map((component) => parseDecimal(component.pct, QTY_SCALE, `${component.itemId}.pct`));
    const otherTotal = sumMinor(parts);
    if (upTo.length === 1) {
      const remainder = hundred - otherTotal;
      if (remainder <= BigInt(0)) {
        fail("PERCENT_TOTAL_OUT_OF_TOLERANCE", "\u0628\u0627\u0642\u064A \u0627\u0644\u0645\u0643\u0648\u0651\u0646 \xAB\u062D\u062A\u0649 \u0661\u0660\u0660\u066A\xBB \u0628\u0642\u0649 \u0635\u0641\u0631 \u0623\u0648 \u0623\u0642\u0644", {
          otherTotal: formatDecimal(otherTotal, QTY_SCALE)
        });
      }
      const components = version.components.map((component) => ({
        itemId: component.itemId,
        pct: component.isUpToHundred === true ? formatDecimal(remainder, QTY_SCALE) : formatDecimal(parseDecimal(component.pct, QTY_SCALE), QTY_SCALE),
        isUpToHundred: component.isUpToHundred === true
      }));
      return { total: formatDecimal(hundred, QTY_SCALE), components };
    }
    const difference = otherTotal - hundred;
    const absolute = difference < BigInt(0) ? -difference : difference;
    if (absolute > tolerance) {
      fail(
        "PERCENT_TOTAL_OUT_OF_TOLERANCE",
        `\u0645\u062C\u0645\u0648\u0639 \u0627\u0644\u0646\u0633\u0628 ${formatDecimal(otherTotal, QTY_SCALE)} \u0648\u0627\u0644\u0645\u0633\u0645\u0648\u062D 100 \xB1 ${formatDecimal(tolerance, QTY_SCALE)}`,
        {
          total: formatDecimal(otherTotal, QTY_SCALE),
          tolerance: formatDecimal(tolerance, QTY_SCALE)
        }
      );
    }
    return {
      total: formatDecimal(otherTotal, QTY_SCALE),
      components: version.components.map((component) => ({
        itemId: component.itemId,
        pct: formatDecimal(parseDecimal(component.pct, QTY_SCALE), QTY_SCALE),
        isUpToHundred: false
      }))
    };
  }
  function scaleFormula(version, targetQty, targetUnit, options = {}) {
    const check = assertPercentTotal(version);
    const warnings = [];
    const baseDimension = unitDefinition(version.baseUnit).dimension;
    const targetDefinition = unitDefinition(targetUnit);
    const target = parseDecimal(targetQty, QTY_SCALE, "targetQty");
    if (target <= BigInt(0)) {
      fail("BATCH_SIZE_INVALID", "\u0643\u0645\u064A\u0629 \u0627\u0644\u062F\u0641\u0639\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631", { targetQty });
    }
    let targetBase;
    if (targetDefinition.dimension === baseDimension) {
      targetBase = toBaseQty(targetQty, targetUnit).base;
    } else {
      const density = requireDensity(
        options.productDensityGPerMl ?? version.productDensityGPerMl ?? null,
        version.formulaId
      );
      const converted = convertQty({
        qty: targetQty,
        from: targetUnit,
        to: version.baseUnit,
        density: formatDecimal(density, QTY_SCALE),
        itemId: version.formulaId
      });
      targetBase = toBaseQty(converted, version.baseUnit).base;
    }
    const hundred = parseDecimal("100", QTY_SCALE);
    const exactBase = [];
    for (const effective of check.components) {
      const component = version.components.find((candidate) => candidate.itemId === effective.itemId);
      const pct2 = parseDecimal(effective.pct, QTY_SCALE, `${component.itemId}.pct`);
      const base = divRound(pct2 * targetBase, hundred);
      exactBase.push({ itemId: component.itemId, base, component, pct: pct2 });
    }
    let roundedTotal = BigInt(0);
    const roundedBase = exactBase.map((line2) => {
      const rounded = roundTo(line2.base, QTY_SCALE, QTY_OUTPUT_SCALE) * BigInt(10) ** BigInt(QTY_SCALE - QTY_OUTPUT_SCALE);
      roundedTotal += rounded;
      return rounded;
    });
    const diff = targetBase - roundedTotal;
    let adjustedIndex = null;
    if (diff !== BigInt(0) && exactBase.length > 0) {
      const priority = exactBase.findIndex((line2) => line2.component.isUpToHundred === true);
      if (priority >= 0) {
        adjustedIndex = priority;
      } else {
        let best = 0;
        for (let index = 1; index < roundedBase.length; index += 1) {
          if (roundedBase[index] > roundedBase[best]) best = index;
        }
        adjustedIndex = best;
      }
      roundedBase[adjustedIndex] = roundedBase[adjustedIndex] + diff;
    }
    const components = exactBase.map((line2, index) => {
      const base = roundedBase[index];
      const componentUnit = line2.component.unit;
      const unitDimension = unitDefinition(componentUnit).dimension;
      let qtyInUnit;
      if (unitDimension === baseDimension) {
        qtyInUnit = parseDecimal(fromBaseQty(base, componentUnit), QTY_SCALE, "qty");
      } else {
        const density = requireDensity(
          line2.component.densityGPerMl ?? null,
          line2.component.itemId
        );
        const converted = convertQty({
          qty: fromBaseQty(base, version.baseUnit),
          from: version.baseUnit,
          to: componentUnit,
          density: formatDecimal(density, QTY_SCALE),
          itemId: line2.component.itemId
        });
        qtyInUnit = parseDecimal(converted, QTY_SCALE, "qty");
      }
      return {
        itemId: line2.itemId,
        pct: formatDecimal(line2.pct, QTY_SCALE),
        unit: componentUnit,
        qty: roundQty(formatDecimal(qtyInUnit, QTY_SCALE)),
        qtyBase: formatDecimal(base, QTY_SCALE),
        isUpToHundred: line2.component.isUpToHundred === true
      };
    });
    const yieldPct = parseDecimal(version.yieldPct, QTY_SCALE, "yieldPct");
    if (yieldPct <= BigInt(0) || yieldPct > hundred) {
      fail("BATCH_SIZE_INVALID", "\u0646\u0633\u0628\u0629 \u0627\u0644\u0646\u0627\u062A\u062C \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631 \u0648\u062D\u062A\u0649 \u0661\u0660\u0660", { yieldPct: version.yieldPct });
    }
    const expectedOutput = divRound(targetBase * yieldPct, hundred);
    return {
      formulaId: version.formulaId,
      versionNo: version.versionNo,
      targetQty: formatDecimal(target, QTY_SCALE),
      targetUnit,
      batchBase: formatDecimal(targetBase, QTY_SCALE),
      components,
      roundingRemainder: formatDecimal(diff, QTY_SCALE),
      adjustedItemId: adjustedIndex === null ? null : components[adjustedIndex].itemId,
      note: diff === BigInt(0) ? null : `\u0641\u0631\u0642 \u062A\u0642\u0631\u064A\u0628 ${formatDecimal(diff, QTY_SCALE)} \u0645\u0646 \u0627\u0644\u0648\u062D\u062F\u0629 \u0627\u0644\u0623\u0633\u0627\u0633\u064A\u0629 \u0627\u062A\u062D\u0637 \u0639\u0644\u0649 ${components[adjustedIndex].itemId}`,
      expectedOutputQty: formatDecimal(expectedOutput, QTY_SCALE),
      warnings
    };
  }
  function batchCost(version, targetQty, targetUnit, prices, options = {}) {
    const scaled = scaleFormula(version, targetQty, targetUnit, options);
    const priceByItem = /* @__PURE__ */ new Map();
    for (const price of prices) priceByItem.set(price.itemId, price);
    const warnings = [...scaled.warnings];
    const lines = [];
    const costs = [];
    for (const component of scaled.components) {
      const price = priceByItem.get(component.itemId);
      if (!price) {
        warnings.push(`\u0645\u0641\u064A\u0634 \u0633\u0639\u0631 \u0645\u0633\u062C\u0644 \u0644\u0644\u0635\u0646\u0641 ${component.itemId}`);
        continue;
      }
      const qtyInPriceUnit = price.per === component.unit ? parseDecimal(component.qty, QTY_SCALE, "qty") : parseDecimal(
        convertQty({
          qty: component.qty,
          from: component.unit,
          to: price.per,
          density: version.components.find((item) => item.itemId === component.itemId)?.densityGPerMl ?? null,
          itemId: component.itemId
        }),
        QTY_SCALE,
        "qty"
      );
      const unitPrice = parseDecimal(price.price, COST_OUTPUT_SCALE, `${component.itemId}.price`);
      const cost = mulScaled(unitPrice, COST_OUTPUT_SCALE, qtyInPriceUnit, QTY_SCALE, COST_OUTPUT_SCALE);
      costs.push(cost);
      lines.push({
        itemId: component.itemId,
        qty: component.qty,
        unit: component.unit,
        price: formatDecimal(unitPrice, COST_OUTPUT_SCALE),
        per: price.per,
        cost: formatDecimal(cost, COST_OUTPUT_SCALE)
      });
    }
    const total = sumMinor(costs);
    const totalQtyBase = parseDecimal(scaled.batchBase, QTY_SCALE);
    const kgBase = parseDecimal("1000", QTY_SCALE);
    const batchKg = divRound(totalQtyBase * BigInt(10) ** BigInt(QTY_SCALE), kgBase);
    const costPerKg = batchKg > BigInt(0) ? formatDecimal(
      divRound(total * BigInt(10) ** BigInt(QTY_SCALE), batchKg),
      COST_OUTPUT_SCALE
    ) : null;
    const density = options.productDensityGPerMl ?? version.productDensityGPerMl ?? null;
    let costPerLitre = null;
    if (density === null || density === void 0 || density === "") {
      warnings.push("\u0627\u0644\u0643\u062B\u0627\u0641\u0629 \u063A\u064A\u0631 \u0645\u0633\u062C\u0644\u0629\u060C \u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0644\u062A\u0631 \u0645\u0634 \u0645\u062D\u0633\u0648\u0628\u0629");
    } else {
      const densityMinor = requireDensity(density, version.formulaId);
      const litres = divRound(totalQtyBase * BigInt(10) ** BigInt(QTY_SCALE), densityMinor * BigInt(1e3));
      if (litres > BigInt(0)) {
        costPerLitre = formatDecimal(
          divRound(total * BigInt(10) ** BigInt(QTY_SCALE), litres),
          COST_OUTPUT_SCALE
        );
      }
    }
    return {
      lines,
      total: formatDecimal(total, COST_OUTPUT_SCALE),
      costPerKg,
      costPerLitre,
      warnings
    };
  }

  // src/db.ts
  var DB_NAME = "bravo-slice";
  var STORE = "kv";
  var KEY = "db-bytes";
  var SCHEMA = `
create table if not exists units (
  id text primary key,
  code text not null unique,
  dimension text not null
);

create table if not exists items (
  id text primary key,
  code text not null unique,
  name_ar text not null,
  item_kind text not null,
  base_unit_id text not null,
  last_purchase_price text not null default '0.0000',
  avg_cost text not null default '0.0000',
  min_qty text,
  density_g_per_ml text,
  track_expiry integer not null default 0,
  shelf_life_days integer,
  is_active integer not null default 1,
  deleted_at text,
  created_at text not null,
  updated_at text not null
);

create table if not exists formulas (
  id text primary key,
  code text not null unique,
  name_ar text not null,
  product_item_id text,
  formula_kind text not null,
  current_version_id text,
  is_confidential integer not null default 0,
  deleted_at text,
  created_at text not null
);

create table if not exists formula_versions (
  id text primary key,
  formula_id text not null,
  version_no integer not null,
  status text not null,
  batch_size_qty text not null,
  batch_size_unit_id text not null,
  yield_pct text not null,
  loss_pct text not null,
  total_cost text,
  created_at text not null,
  unique (formula_id, version_no)
);

create table if not exists formula_lines (
  id text primary key,
  version_id text not null,
  item_id text not null,
  pct_by_weight text not null,
  unit_id text not null,
  is_active_ingredient integer not null default 0,
  sort_order integer not null default 0
);

create table if not exists warehouses (
  id text primary key,
  code text not null unique,
  name_ar text not null,
  is_default integer not null default 0
);

create table if not exists stock_balances (
  item_id text not null,
  warehouse_id text not null,
  qty text not null default '0',
  primary key (item_id, warehouse_id)
);

create table if not exists stock_movements (
  id text primary key,
  op_id text not null unique,
  item_id text not null,
  warehouse_id text not null,
  kind text not null,
  qty text not null,
  unit_cost text,
  reason text not null,
  qty_after text not null,
  created_at text not null
);

create table if not exists sales_invoices (
  id text primary key,
  op_id text not null unique,
  doc_no text not null,
  invoice_date text not null,
  item_id text not null,
  qty text not null,
  unit_price text not null,
  total text not null,
  cogs text not null,
  entry_id text not null,
  created_at text not null
);

create table if not exists journal_entries (
  id text primary key,
  op_id text not null unique,
  doc_no text,
  entry_date text not null,
  description text,
  source_doc_type text,
  source_doc_id text,
  status text not null default 'posted',
  total_debit text not null,
  total_credit text not null,
  created_at text not null
);

create table if not exists journal_lines (
  id text primary key,
  entry_id text not null,
  account_id text not null,
  debit text not null default '0',
  credit text not null default '0',
  party_id text,
  cost_center_id text,
  memo text
);

create table if not exists manufacturing_orders (
  id text primary key,
  op_id text not null unique,
  doc_no text not null,
  product_item_id text not null,
  formula_version_id text,
  planned_qty text not null,
  unit_id text not null,
  status text not null,
  qc_hold integer not null default 0,
  planned_cost text not null default '0.0000',
  actual_cost text not null default '0.0000',
  variance_pct text,
  materials_json text not null,
  events_json text not null default '[]',
  created_at text not null,
  closed_at text
);

create table if not exists stock_reservations (
  id text primary key,
  doc_id text not null,
  item_id text not null,
  qty text not null,
  created_at text not null,
  unique (doc_id, item_id)
);

create table if not exists qc_inspections (
  id text primary key,
  mo_id text not null,
  batch_id text,
  result text not null,
  notes text,
  inspected_at text not null
);

create table if not exists suppliers (
  id text primary key,
  code text not null unique,
  name_ar text not null,
  phone text,
  opening_balance text not null default '0.0000',
  deleted_at text,
  created_at text not null
);

create table if not exists purchase_orders (
  id text primary key,
  doc_no text not null,
  supplier_id text not null,
  status text not null default 'draft',
  order_date text not null,
  total text not null default '0.0000',
  created_at text not null
);

create table if not exists purchase_order_lines (
  id text primary key,
  po_id text not null,
  item_id text not null,
  qty text not null,
  unit_price text not null,
  received_qty text not null default '0.000000',
  sort_order integer not null default 0
);

create table if not exists purchase_invoices (
  id text primary key,
  doc_no text not null,
  po_id text not null,
  supplier_id text not null,
  invoice_date text not null,
  net text not null,
  tax text not null default '0.0000',
  total text not null,
  entry_id text not null,
  created_at text not null
);

create table if not exists customers (
  id text primary key,
  code text not null unique,
  name_ar text not null,
  phone text,
  opening_balance text not null default '0.0000',
  deleted_at text,
  created_at text not null
);

create table if not exists quotes (
  id text primary key,
  doc_no text not null,
  customer_id text not null,
  status text not null default 'draft',
  quote_date text not null,
  total text not null default '0.0000',
  created_at text not null
);

create table if not exists quote_lines (
  id text primary key,
  quote_id text not null,
  item_id text not null,
  qty text not null,
  unit_price text not null,
  sort_order integer not null default 0
);

create table if not exists sales_returns (
  id text primary key,
  doc_no text not null,
  invoice_id text,
  customer_id text not null,
  return_date text not null,
  total text not null,
  cogs text not null,
  entry_id text not null,
  created_at text not null
);

create table if not exists sales_return_lines (
  id text primary key,
  return_id text not null,
  item_id text not null,
  qty text not null,
  unit_price text not null,
  unit_cost text not null
);

create table if not exists shifts (
  id text primary key,
  opened_at text not null,
  opening_cash text not null,
  closed_at text,
  counted_cash text,
  expected_cash text,
  difference text,
  status text not null default 'open'
);

create table if not exists sales_invoice_lines (
  id text primary key,
  invoice_id text not null,
  item_id text not null,
  qty text not null,
  unit_price text not null,
  unit_cost text not null,
  line_total text not null
);

create table if not exists cost_centers (
  id text primary key,
  code text not null unique,
  name_ar text not null
);

create table if not exists period_closings (
  id text primary key,
  period text not null unique,
  closed_at text not null,
  entry_id text not null
);

create index if not exists items_kind_active on items (item_kind, is_active);
create index if not exists journal_lines_entry on journal_lines (entry_id);
create index if not exists stock_movements_item on stock_movements (item_id, created_at);
create index if not exists formula_lines_version on formula_lines (version_id);
`;
  function openIdb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function idbGet(key) {
    const db = await openIdb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const request = tx.objectStore(STORE).get(key);
      request.onsuccess = () => resolve(request.result ?? null);
      request.onerror = () => reject(request.error);
    });
  }
  async function idbPut(key, value) {
    const db = await openIdb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  var Store = class _Store {
    constructor(db) {
      this.pending = Promise.resolve();
      this.db = db;
    }
    static async open() {
      const init = window.initSqlJs;
      if (!init) throw new Error("sql.js \u0644\u0645 \u064A\u062A\u0645 \u062A\u062D\u0645\u064A\u0644\u0647");
      const SQL = await init({ locateFile: (file) => file });
      const saved = await idbGet(KEY);
      const db = saved ? new SQL.Database(saved) : new SQL.Database();
      const store2 = new _Store(db);
      store2.db.run(SCHEMA);
      store2.seedUnits();
      await store2.persist();
      return store2;
    }
    /** يحفظ صورة القاعدة في IndexedDB. كل تعديل بينتظر الحفظ. */
    persist() {
      const bytes = this.db.export();
      this.pending = this.pending.then(() => idbPut(KEY, bytes));
      return this.pending;
    }
    /** المخزن الافتراضي، مرة واحدة، من غير أي بيانات تانية. */
    defaultWarehouseId() {
      const row2 = this.one("select id from warehouses where is_default = 1 limit 1");
      if (row2) return row2.id;
      this.db.run("insert or ignore into warehouses (id, code, name_ar, is_default) values (?, ?, ?, 1)", [
        "wh-main",
        "WH-1",
        "\u0627\u0644\u0645\u062E\u0632\u0646 \u0627\u0644\u0631\u0626\u064A\u0633\u064A"
      ]);
      return "wh-main";
    }
    seedUnits() {
      const existing = this.all("select code from units");
      if (existing.length > 0) return;
      for (const [code, definition] of Object.entries(UNITS)) {
        this.db.run("insert or ignore into units (id, code, dimension) values (?, ?, ?)", [
          `unit-${code}`,
          code,
          definition.dimension
        ]);
      }
    }
    all(sql, params = []) {
      const statement = this.db.prepare(sql);
      try {
        statement.bind(params);
        const rows = [];
        while (statement.step()) rows.push(statement.getAsObject());
        return rows;
      } finally {
        statement.free();
      }
    }
    one(sql, params = []) {
      return this.all(sql, params)[0] ?? null;
    }
    // ===== المواد الخام =====
    listMaterials() {
      return this.all(
        `select * from items where deleted_at is null order by created_at desc, code asc`
      );
    }
    findMaterial(id) {
      return this.one("select * from items where id = ? and deleted_at is null", [id]);
    }
    countMaterials() {
      const row2 = this.one(
        "select count(*) as n from items where deleted_at is null"
      );
      return Number(row2?.n ?? 0);
    }
    codeTaken(code, exceptId) {
      const row2 = this.one("select count(*) as n from items where code = ? and id <> ?", [
        code,
        exceptId ?? ""
      ]);
      return Number(row2?.n ?? 0) > 0;
    }
    insertMaterial(input) {
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const id = cryptoId();
      this.db.run(
        `insert into items (id, code, name_ar, item_kind, base_unit_id, last_purchase_price, avg_cost,
        min_qty, density_g_per_ml, track_expiry, shelf_life_days, is_active, deleted_at, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, null, ?, ?)`,
        [
          id,
          input.code,
          input.name_ar,
          input.item_kind,
          input.base_unit_id,
          input.last_purchase_price,
          input.last_purchase_price,
          input.min_qty,
          input.density_g_per_ml,
          input.track_expiry,
          input.shelf_life_days,
          now,
          now
        ]
      );
      const saved = this.findMaterial(id);
      if (!saved) throw new Error("\u0627\u0644\u0635\u0646\u0641 \u0645\u0627 \u0627\u062A\u062D\u0641\u0638\u0634");
      return saved;
    }
    updateMaterial(id, input) {
      this.db.run(
        `update items set code = ?, name_ar = ?, item_kind = ?, base_unit_id = ?,
        last_purchase_price = ?, min_qty = ?, density_g_per_ml = ?, track_expiry = ?,
        shelf_life_days = ?, updated_at = ?
       where id = ? and deleted_at is null`,
        [
          input.code,
          input.name_ar,
          input.item_kind,
          input.base_unit_id,
          input.last_purchase_price,
          input.min_qty,
          input.density_g_per_ml,
          input.track_expiry,
          input.shelf_life_days,
          (/* @__PURE__ */ new Date()).toISOString(),
          id
        ]
      );
    }
    /** حذف ناعم زي ما المستند بيفرض: deleted_at بيتسجل والصف بيفضل. */
    softDeleteMaterial(id) {
      this.db.run("update items set deleted_at = ?, updated_at = ? where id = ?", [
        (/* @__PURE__ */ new Date()).toISOString(),
        (/* @__PURE__ */ new Date()).toISOString(),
        id
      ]);
    }
    /** المواد المستخدمة في تركيبة ممنوع تتحذف، عشان التركيبات ما تبقاش معلقة. */
    materialUsedInFormulas(id) {
      const row2 = this.one(
        `select count(*) as n from formula_lines l
       join formula_versions v on v.id = l.version_id
       join formulas f on f.id = v.formula_id
       where l.item_id = ? and f.deleted_at is null`,
        [id]
      );
      return Number(row2?.n ?? 0);
    }
    // ===== التركيبات =====
    listFormulas() {
      return this.all(
        `select f.*, v.version_no as version_no,
              (select count(*) from formula_lines l where l.version_id = v.id) as lines,
              (select coalesce(sum(cast(l.pct_by_weight as real)), 0) from formula_lines l where l.version_id = v.id) as total_pct
       from formulas f
       join formula_versions v on v.id = f.current_version_id
       where f.deleted_at is null
       order by f.created_at desc`
      );
    }
    codeTakenFormula(code) {
      const row2 = this.one("select count(*) as n from formulas where code = ?", [code]);
      return Number(row2?.n ?? 0) > 0;
    }
    createFormula(input) {
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const formulaId = cryptoId();
      const versionId = cryptoId();
      this.db.run("begin");
      try {
        this.db.run(
          `insert into formulas (id, code, name_ar, product_item_id, formula_kind, current_version_id,
          is_confidential, deleted_at, created_at)
         values (?, ?, ?, null, ?, ?, 0, null, ?)`,
          [formulaId, input.code, input.name_ar, input.formula_kind, versionId, now]
        );
        this.db.run(
          `insert into formula_versions (id, formula_id, version_no, status, batch_size_qty,
          batch_size_unit_id, yield_pct, loss_pct, total_cost, created_at)
         values (?, ?, 1, 'draft', ?, ?, '100.000000', '0.000000', null, ?)`,
          [versionId, formulaId, input.batch_size_qty, input.batch_size_unit_id, now]
        );
        input.lines.forEach((line2, index) => {
          this.db.run(
            `insert into formula_lines (id, version_id, item_id, pct_by_weight, unit_id,
            is_active_ingredient, sort_order)
           values (?, ?, ?, ?, ?, 0, ?)`,
            [cryptoId(), versionId, line2.item_id, line2.pct_by_weight, line2.unit_id, index]
          );
        });
        this.db.run("commit");
      } catch (error) {
        this.db.run("rollback");
        throw error;
      }
      this.ensureProductForFormula(formulaId);
      return formulaId;
    }
    getFormula(formulaId) {
      const formula = this.one("select * from formulas where id = ? and deleted_at is null", [
        formulaId
      ]);
      if (!formula) return null;
      const version = this.one(
        "select * from formula_versions where id = ?",
        [formula.current_version_id ?? ""]
      );
      if (!version) return null;
      const lines = this.all(
        "select * from formula_lines where version_id = ? order by sort_order",
        [version.id]
      );
      return { formula, version, lines };
    }
    softDeleteFormula(id) {
      this.db.run("update formulas set deleted_at = ? where id = ?", [(/* @__PURE__ */ new Date()).toISOString(), id]);
    }
    // ===== المنتج النهائي من التركيبة =====
    /** كل تركيبة ليها منتج نهائي (صنف kind = finished) عشان يتخزن ويتباع. */
    ensureProductForFormula(formulaId) {
      const formula = this.one("select * from formulas where id = ?", [formulaId]);
      if (!formula) return null;
      if (formula.product_item_id) return formula.product_item_id;
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const itemId = cryptoId();
      const code = `FG-${formula.code}`;
      const exists = this.one("select id from items where code = ?", [code]);
      const finalId = exists?.id ?? itemId;
      if (!exists) {
        this.db.run(
          `insert into items (id, code, name_ar, item_kind, base_unit_id, last_purchase_price, avg_cost,
          min_qty, density_g_per_ml, track_expiry, shelf_life_days, is_active, deleted_at, created_at, updated_at)
         values (?, ?, ?, 'finished', 'kg', '0.0000', '0.0000', null, null, 0, null, 1, null, ?, ?)`,
          [finalId, code, formula.name_ar, now, now]
        );
      }
      this.db.run("update formulas set product_item_id = ? where id = ?", [finalId, formulaId]);
      return finalId;
    }
    listFinishedProducts() {
      const missing = this.all(
        "select id from formulas where deleted_at is null and product_item_id is null"
      );
      for (const row2 of missing) this.ensureProductForFormula(row2.id);
      if (missing.length > 0) void this.persist();
      return this.all(
        `select * from items where item_kind = 'finished' and deleted_at is null order by created_at desc`
      );
    }
    // ===== المخزون =====
    balances() {
      const warehouse = this.defaultWarehouseId();
      return this.all(
        `select i.*, coalesce(b.qty, '0') as balance_qty
       from items i
       left join stock_balances b on b.item_id = i.id and b.warehouse_id = ?
       where i.deleted_at is null
       order by i.created_at desc`,
        [warehouse]
      ).map((row2) => ({ item: row2, qty: String(row2.balance_qty) }));
    }
    balanceOf(itemId) {
      const warehouse = this.defaultWarehouseId();
      const row2 = this.one(
        "select qty from stock_balances where item_id = ? and warehouse_id = ?",
        [itemId, warehouse]
      );
      return row2?.qty ?? "0.000000";
    }
    movementWithOp(opId) {
      return this.one("select id from stock_movements where op_id = ?", [opId]);
    }
    /**
     * حركة مخزون واحدة: بتتسجل في دفتر الحركات بـ op_id فريد، فلو نفس الحركة
     * اتحاولت تاني بتترفض بدل ما تتحسب مرتين. الرصيد بيتحدث في نفس اللحظة،
     * والمنصرف بيتشال من الرصيد المتاح ومش بيسمح برصيد سالب.
     */
    applyMovement(input) {
      const warehouse = this.defaultWarehouseId();
      if (this.movementWithOp(input.opId)) {
        throw new DomainFail("DUPLICATE_MOVEMENT", "\u0627\u0644\u062D\u0631\u0643\u0629 \u062F\u064A \u0627\u062A\u0633\u062C\u0644\u062A \u0642\u0628\u0644 \u0643\u062F\u0647 \u0648\u0645\u0628\u062A\u062A\u062D\u0633\u0628\u0634 \u0645\u0631\u062A\u064A\u0646");
      }
      const qty2 = Number(input.qty);
      if (!Number.isFinite(qty2) || qty2 <= 0) {
        throw new DomainFail("COST_INPUT_INVALID", "\u0627\u0644\u0643\u0645\u064A\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631");
      }
      if (input.reason.trim().length < 3) {
        throw new DomainFail("COST_INPUT_INVALID", "\u0627\u0643\u062A\u0628 \u0633\u0628\u0628 \u0627\u0644\u062D\u0631\u0643\u0629");
      }
      const current = Number(this.balanceOf(input.itemId));
      if (input.kind === "out" && qty2 > current + 1e-9) {
        throw new DomainFail("INSUFFICIENT_STOCK", "\u0627\u0644\u0631\u0635\u064A\u062F \u0645\u0634 \u0643\u0627\u0641\u064A \u0644\u0644\u0635\u0631\u0641");
      }
      const after = input.kind === "in" ? current + qty2 : current - qty2;
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const id = cryptoId();
      this.db.run(
        `insert into stock_movements (id, op_id, item_id, warehouse_id, kind, qty, unit_cost, reason, qty_after, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, input.opId, input.itemId, warehouse, input.kind, qty2.toFixed(6), input.unitCost, input.reason.trim(), after.toFixed(6), now]
      );
      this.db.run(
        `insert into stock_balances (item_id, warehouse_id, qty) values (?, ?, ?)
       on conflict (item_id, warehouse_id) do update set qty = excluded.qty`,
        [input.itemId, warehouse, after.toFixed(6)]
      );
      const cost = Number(input.unitCost ?? "0");
      if (input.kind === "in" && Number.isFinite(cost) && cost > 0) {
        this.db.run("update items set last_purchase_price = ? where id = ?", [
          cost.toFixed(4),
          input.itemId
        ]);
      }
      return { id, qtyAfter: after.toFixed(6) };
    }
    movements(itemId) {
      return this.all(
        `select m.*, i.name_ar from stock_movements m join items i on i.id = m.item_id
       ${itemId ? "where m.item_id = ?" : ""}
       order by m.created_at desc limit 200`,
        itemId ? [itemId] : []
      );
    }
    // ===== الفواتير والقيود =====
    nextInvoiceNo() {
      const row2 = this.one("select count(*) as n from sales_invoices");
      return `INV-${String(Number(row2?.n ?? 0) + 1).padStart(4, "0")}`;
    }
    /** فاتورة بيع: بتخصم المخزون، وبتسجل القيد اللي بناه محرك الحسابات زي ما هو. */
    createInvoice(input) {
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const entryId = cryptoId();
      this.db.run("begin");
      try {
        this.db.run(
          `insert into journal_entries (id, op_id, doc_no, entry_date, description, source_doc_type,
          source_doc_id, status, total_debit, total_credit, created_at)
         values (?, ?, ?, ?, ?, ?, ?, 'posted', ?, ?, ?)`,
          [
            entryId,
            input.entry.opId,
            input.entry.docNo,
            input.entry.entryDate,
            input.entry.description,
            input.entry.sourceDocType,
            input.entry.sourceDocId,
            input.entry.totalDebit,
            input.entry.totalCredit,
            now
          ]
        );
        for (const line2 of input.entry.lines) {
          this.db.run(
            `insert into journal_lines (id, entry_id, account_id, debit, credit, party_id, cost_center_id, memo)
           values (?, ?, ?, ?, ?, ?, ?, ?)`,
            [cryptoId(), entryId, line2.accountId, line2.debit, line2.credit, line2.partyId, line2.costCenterId, line2.memo]
          );
        }
        this.db.run(
          `insert into sales_invoices (id, op_id, doc_no, invoice_date, item_id, qty, unit_price, total, cogs, entry_id, created_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            input.invoiceId,
            `invoice:${input.invoiceId}`,
            input.docNo,
            input.date,
            input.itemId,
            input.qty,
            input.unitPrice,
            input.total,
            input.cogs,
            entryId,
            now
          ]
        );
        this.db.run("commit");
      } catch (error) {
        this.db.run("rollback");
        throw error;
      }
    }
    invoices() {
      return this.all(
        `select s.*, i.name_ar from sales_invoices s join items i on i.id = s.item_id
       order by s.created_at desc limit 200`
      );
    }
    entries() {
      return this.all(
        `select e.*, (select count(*) from journal_lines l where l.entry_id = e.id) as lines
       from journal_entries e order by e.created_at desc limit 200`
      );
    }
    /** التركيبة المربوطة بمنتج نهائي، عشان تكلفة الكيلو تتحسب من محرك التكاليف. */
    formulaForProduct(itemId) {
      const row2 = this.one(
        "select id from formulas where product_item_id = ? and deleted_at is null",
        [itemId]
      );
      return row2 ? this.getFormula(row2.id) : null;
    }
    /** تكلفة الكيلو من محرك التحجيم والتكاليف، بأسعار الخامات الحالية. */
    productCostPerKg(formulaId) {
      const data = this.getFormula(formulaId);
      if (!data) throw new Error("\u0645\u0641\u064A\u0634 \u062A\u0631\u0643\u064A\u0628\u0629 \u0644\u0644\u0645\u0646\u062A\u062C \u062F\u0647");
      const materials = this.listMaterials();
      const prices = materials.map((material) => ({
        itemId: material.id,
        price: material.last_purchase_price,
        per: material.base_unit_id
      }));
      const version = {
        formulaId: data.formula.id,
        versionNo: data.version.version_no,
        status: "draft",
        baseQty: data.version.batch_size_qty,
        baseUnit: data.version.batch_size_unit_id,
        yieldPct: data.version.yield_pct,
        productDensityGPerMl: null,
        components: data.lines.map((line2) => ({
          itemId: line2.item_id,
          pct: line2.pct_by_weight,
          unit: line2.unit_id,
          densityGPerMl: materials.find((m) => m.id === line2.item_id)?.density_g_per_ml ?? null
        }))
      };
      const cost = batchCost(version, version.baseQty, version.baseUnit, prices);
      if (!cost.costPerKg) throw new Error("\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0643\u064A\u0644\u0648 \u0645\u0634 \u0645\u062D\u0633\u0648\u0628\u0629\u060C \u0631\u0627\u062C\u0639 \u0648\u062D\u062F\u0627\u062A \u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629");
      return cost.costPerKg;
    }
    entryLines(entryId) {
      return this.all(
        "select account_id, debit, credit, memo from journal_lines where entry_id = ? order by debit desc, account_id",
        [entryId]
      );
    }
    // ===== التصنيع والجودة =====
    /** حركة مخزون داخلية بأمر تصنيع: بنفس قواعد الترحيل، ومش بتتكرر لو نفس الـ op_id. */
    postStock(input) {
      const warehouse = this.defaultWarehouseId();
      if (this.movementWithOp(input.opId)) return { qtyAfter: this.balanceOf(input.itemId) };
      const current = Number(this.balanceOf(input.itemId));
      const amount = Number(input.qty);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new DomainFail("COST_INPUT_INVALID", "\u0627\u0644\u0643\u0645\u064A\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631");
      }
      if (input.kind === "out" && amount > current + 1e-9) {
        throw new DomainFail("INSUFFICIENT_STOCK", "\u0627\u0644\u0631\u0635\u064A\u062F \u0645\u0634 \u0643\u0627\u0641\u064A \u0644\u0644\u0635\u0631\u0641");
      }
      const after = input.kind === "in" ? current + amount : current - amount;
      const now = (/* @__PURE__ */ new Date()).toISOString();
      this.db.run(
        `insert into stock_movements (id, op_id, item_id, warehouse_id, kind, qty, unit_cost, reason, qty_after, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [cryptoId(), input.opId, input.itemId, warehouse, input.kind, amount.toFixed(6), input.unitCost, input.reason, after.toFixed(6), now]
      );
      this.db.run(
        `insert into stock_balances (item_id, warehouse_id, qty) values (?, ?, ?)
       on conflict (item_id, warehouse_id) do update set qty = excluded.qty`,
        [input.itemId, warehouse, after.toFixed(6)]
      );
      return { qtyAfter: after.toFixed(6) };
    }
    nextMoNo() {
      const row2 = this.one("select count(*) as n from manufacturing_orders");
      return `MO-${String(Number(row2?.n ?? 0) + 1).padStart(4, "0")}`;
    }
    createMo(input) {
      const id = cryptoId();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      this.db.run(
        `insert into manufacturing_orders (id, op_id, doc_no, product_item_id, formula_version_id,
        planned_qty, unit_id, status, qc_hold, planned_cost, actual_cost, variance_pct,
        materials_json, events_json, created_at, closed_at)
       values (?, ?, ?, ?, ?, ?, ?, 'draft', 0, '0.0000', '0.0000', null, ?, '[]', ?, null)`,
        [id, input.opId, this.nextMoNo(), input.productItemId, input.formulaVersionId, input.plannedQty, input.unitId, JSON.stringify(input.materials), now]
      );
      return id;
    }
    moList() {
      return this.all(
        `select m.id, m.doc_no, m.product_item_id, i.name_ar, m.planned_qty, m.unit_id, m.status,
              m.qc_hold, m.planned_cost, m.actual_cost, m.variance_pct, m.created_at
       from manufacturing_orders m join items i on i.id = m.product_item_id
       order by m.created_at desc`
      );
    }
    moRow(id) {
      return this.one("select * from manufacturing_orders where id = ?", [id]);
    }
    saveMo(id, patch) {
      this.db.run(
        `update manufacturing_orders set status = ?, qc_hold = ?, planned_cost = ?, actual_cost = ?,
        variance_pct = ?, events_json = ?, closed_at = ? where id = ?`,
        [patch.status, patch.qcHold ? 1 : 0, patch.plannedCost, patch.actualCost, patch.variancePct, JSON.stringify(patch.events), patch.closedAt, id]
      );
    }
    reserveStock(input) {
      const now = (/* @__PURE__ */ new Date()).toISOString();
      this.db.run(
        `insert into stock_reservations (id, doc_id, item_id, qty, created_at) values (?, ?, ?, ?, ?)
       on conflict (doc_id, item_id) do update set qty = excluded.qty`,
        [cryptoId(), input.docId, input.itemId, input.qty, now]
      );
    }
    releaseStock(input) {
      this.db.run("delete from stock_reservations where doc_id = ? and item_id = ?", [
        input.docId,
        input.itemId
      ]);
    }
    /** المحجوز لصنف، وممكن نستثني أمر واحد عشان نحسب المتاح له. */
    reservedTotal(itemId, exceptDocId) {
      const row2 = exceptDocId ? this.one(
        "select coalesce(sum(cast(qty as real)), 0) as qty from stock_reservations where item_id = ? and doc_id <> ?",
        [itemId, exceptDocId]
      ) : this.one(
        "select coalesce(sum(cast(qty as real)), 0) as qty from stock_reservations where item_id = ?",
        [itemId]
      );
      return Number(row2?.qty ?? 0).toFixed(6);
    }
    availableFor(itemId, docId) {
      const balance = Number(this.balanceOf(itemId));
      const reserved = Number(this.reservedTotal(itemId, docId));
      const available = balance - reserved;
      return (available > 0 ? available : 0).toFixed(6);
    }
    moIssue(input) {
      this.postStock({
        opId: input.opId,
        itemId: input.itemId,
        kind: "out",
        qty: input.qty,
        unitCost: input.unitCost,
        reason: `\u0635\u0631\u0641 \u0644\u0623\u0645\u0631 \u062A\u0635\u0646\u064A\u0639 ${input.docId}`
      });
    }
    moProduce(input) {
      this.postStock({
        opId: input.opId,
        itemId: input.itemId,
        kind: "in",
        qty: input.qty,
        unitCost: input.unitCost,
        reason: `\u0627\u0633\u062A\u0644\u0627\u0645 \u0625\u0646\u062A\u0627\u062C ${input.docId}`
      });
    }
    addQc(input) {
      this.db.run(
        "insert into qc_inspections (id, mo_id, batch_id, result, notes, inspected_at) values (?, ?, ?, ?, ?, ?)",
        [cryptoId(), input.moId, input.batchId, input.result, input.notes, (/* @__PURE__ */ new Date()).toISOString()]
      );
    }
    qcFor(moId) {
      return this.all(
        "select result, notes, inspected_at, batch_id from qc_inspections where mo_id = ? order by inspected_at desc",
        [moId]
      );
    }
    // ===== المشتريات =====
    /** قيد محاسبي من محرك الترحيل زي ما هو، وبنفس الـ op_id مرة واحدة بس. */
    postEntry(entry) {
      const existing = this.one("select id from journal_entries where op_id = ?", [entry.opId]);
      if (existing) return existing.id;
      if (this.isPeriodClosed(entry.entryDate)) {
        throw new DomainFail("PERIOD_CLOSED", "\u0627\u0644\u0641\u062A\u0631\u0629 \u062F\u064A \u0645\u0642\u0641\u0648\u0644\u0629\u060C \u0645\u064A\u0646\u0641\u0639\u0634 \u064A\u062A\u0631\u062D\u0644 \u0641\u064A\u0647\u0627 \u0642\u064A\u062F \u062C\u062F\u064A\u062F");
      }
      const entryId = cryptoId();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      this.db.run("begin");
      try {
        this.db.run(
          `insert into journal_entries (id, op_id, doc_no, entry_date, description, source_doc_type,
          source_doc_id, status, total_debit, total_credit, created_at)
         values (?, ?, ?, ?, ?, ?, ?, 'posted', ?, ?, ?)`,
          [entryId, entry.opId, entry.docNo, entry.entryDate, entry.description, entry.sourceDocType, entry.sourceDocId, entry.totalDebit, entry.totalCredit, now]
        );
        for (const line2 of entry.lines) {
          this.db.run(
            `insert into journal_lines (id, entry_id, account_id, debit, credit, party_id, cost_center_id, memo)
           values (?, ?, ?, ?, ?, ?, ?, ?)`,
            [cryptoId(), entryId, line2.accountId, line2.debit, line2.credit, line2.partyId, line2.costCenterId, line2.memo]
          );
        }
        this.db.run("commit");
      } catch (error) {
        this.db.run("rollback");
        throw error;
      }
      return entryId;
    }
    listSuppliers() {
      return this.all(
        `select s.*, (select coalesce(sum(cast(i.total as real)), 0) from purchase_invoices i where i.supplier_id = s.id) as invoiced
       from suppliers s where s.deleted_at is null order by s.created_at desc`
      ).map((row2) => ({
        id: row2.id,
        code: row2.code,
        name_ar: row2.name_ar,
        phone: row2.phone,
        opening_balance: row2.opening_balance,
        balance: (Number(row2.opening_balance) + Number(row2.invoiced)).toFixed(4)
      }));
    }
    insertSupplier(input) {
      const id = cryptoId();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      this.db.run(
        `insert into suppliers (id, code, name_ar, phone, opening_balance, deleted_at, created_at)
       values (?, ?, ?, ?, ?, null, ?)`,
        [id, input.code, input.name_ar, input.phone, input.opening_balance, now]
      );
      return id;
    }
    updateSupplier(id, input) {
      this.db.run("update suppliers set name_ar = ?, phone = ?, opening_balance = ? where id = ?", [
        input.name_ar,
        input.phone,
        input.opening_balance,
        id
      ]);
    }
    softDeleteSupplier(id) {
      this.db.run("update suppliers set deleted_at = ? where id = ?", [(/* @__PURE__ */ new Date()).toISOString(), id]);
    }
    supplierCodeTaken(code) {
      return this.one("select id from suppliers where code = ?", [code]) !== null;
    }
    nextPoNo() {
      const row2 = this.one("select count(*) as n from purchase_orders");
      return `PO-${String(Number(row2?.n ?? 0) + 1).padStart(4, "0")}`;
    }
    createPo(input) {
      const id = cryptoId();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const date = now.slice(0, 10);
      const total = input.lines.reduce((sum, line2) => sum + Number(line2.qty) * Number(line2.unitPrice), 0).toFixed(4);
      this.db.run("begin");
      try {
        this.db.run(
          `insert into purchase_orders (id, doc_no, supplier_id, status, order_date, total, created_at)
         values (?, ?, ?, 'draft', ?, ?, ?)`,
          [id, this.nextPoNo(), input.supplierId, date, total, now]
        );
        input.lines.forEach((line2, index) => {
          this.db.run(
            `insert into purchase_order_lines (id, po_id, item_id, qty, unit_price, received_qty, sort_order)
           values (?, ?, ?, ?, ?, '0.000000', ?)`,
            [cryptoId(), id, line2.itemId, line2.qty, line2.unitPrice, index]
          );
        });
        this.db.run("commit");
      } catch (error) {
        this.db.run("rollback");
        throw error;
      }
      return id;
    }
    poList() {
      return this.all(
        `select p.id, p.doc_no, p.supplier_id, s.name_ar as supplier_name, p.status, p.order_date, p.total
       from purchase_orders p join suppliers s on s.id = p.supplier_id
       order by p.created_at desc`
      );
    }
    poRow(id) {
      return this.one(
        `select p.id, p.doc_no, p.supplier_id, s.name_ar as supplier_name, p.status, p.order_date, p.total
       from purchase_orders p join suppliers s on s.id = p.supplier_id where p.id = ?`,
        [id]
      );
    }
    poLines(poId) {
      return this.all(
        `select l.id, l.item_id, i.name_ar, l.qty, l.unit_price, l.received_qty
       from purchase_order_lines l join items i on i.id = l.item_id
       where l.po_id = ? order by l.sort_order`,
        [poId]
      );
    }
    /** استلام كمية من سطر أمر الشراء: بيدخل المخزن بحركة، وبيتحدث المستلم في السطر. */
    receivePoLine(input) {
      const line2 = this.one(
        "select item_id, qty, received_qty from purchase_order_lines where id = ?",
        [input.lineId]
      );
      if (!line2) throw new DomainFail("DOC_NOT_FOUND", "\u0633\u0637\u0631 \u0623\u0645\u0631 \u0627\u0644\u0634\u0631\u0627\u0621 \u0645\u0634 \u0645\u0648\u062C\u0648\u062F");
      const ordered = Number(line2.qty);
      const received = Number(line2.received_qty);
      const amount = Number(input.qty);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new DomainFail("COST_INPUT_INVALID", "\u0627\u0644\u0643\u0645\u064A\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631");
      }
      if (received + amount > ordered + 1e-9) {
        throw new DomainFail("OVER_RECEIPT", "\u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u0633\u062A\u0644\u0645\u0629 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u0641\u064A \u0623\u0645\u0631 \u0627\u0644\u0634\u0631\u0627\u0621");
      }
      this.postStock({
        opId: `po-receive:${input.poId}:${input.lineId}:${(received + amount).toFixed(6)}`,
        itemId: line2.item_id,
        kind: "in",
        qty: amount.toFixed(6),
        unitCost: input.unitCost,
        reason: `\u0627\u0633\u062A\u0644\u0627\u0645 \u0623\u0645\u0631 \u0634\u0631\u0627\u0621 ${input.docNo}`
      });
      this.db.run("update purchase_order_lines set received_qty = ? where id = ?", [
        (received + amount).toFixed(6),
        input.lineId
      ]);
      const open = this.all(
        "select qty, received_qty from purchase_order_lines where po_id = ?",
        [input.poId]
      );
      const complete = open.every((row2) => Number(row2.received_qty) + 1e-9 >= Number(row2.qty));
      this.db.run("update purchase_orders set status = ? where id = ?", [complete ? "received" : "partial", input.poId]);
    }
    poReceivedValue(poId) {
      const rows = this.all(
        "select received_qty as qty, unit_price from purchase_order_lines where po_id = ?",
        [poId]
      );
      return rows.reduce((sum, row2) => sum + Number(row2.qty) * Number(row2.unit_price), 0).toFixed(4);
    }
    createPurchaseInvoice(input) {
      const id = cryptoId();
      this.db.run(
        `insert into purchase_invoices (id, doc_no, po_id, supplier_id, invoice_date, net, tax, total, entry_id, created_at)
       values (?, ?, ?, ?, ?, ?, '0.0000', ?, ?, ?)`,
        [id, input.docNo, input.poId, input.supplierId, (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), input.net, input.total, input.entryId, (/* @__PURE__ */ new Date()).toISOString()]
      );
      return id;
    }
    setPoStatus(poId, status) {
      this.db.run("update purchase_orders set status = ? where id = ?", [status, poId]);
    }
    purchaseInvoices(poId) {
      return this.all(
        `select i.id, i.doc_no, i.po_id, s.name_ar as supplier_name, i.total, i.entry_id, i.invoice_date
       from purchase_invoices i join suppliers s on s.id = i.supplier_id
       ${poId ? "where i.po_id = ?" : ""} order by i.created_at desc`,
        poId ? [poId] : []
      );
    }
    // ===== المبيعات والكاشير =====
    /** عمود جديد على جدول موجود من غير ما نكسر قاعدة عند مستخدم قديم. */
    ensureColumn(table, column, ddl) {
      try {
        this.db.run(`alter table ${table} add column ${column} ${ddl}`);
      } catch {
      }
    }
    ensureSalesColumns() {
      this.ensureColumn("sales_invoices", "customer_id", "text");
      this.ensureColumn("sales_invoices", "shift_id", "text");
      this.ensureColumn("journal_entries", "reversal_of", "text");
      this.ensureColumn("journal_entries", "reversed_by", "text");
      this.seedCostCenters();
    }
    listCustomers() {
      return this.all(
        `select c.*,
        (select coalesce(sum(cast(i.total as real)), 0) from sales_invoices i where i.customer_id = c.id) as invoiced,
        (select coalesce(sum(cast(r.total as real)), 0) from sales_returns r where r.customer_id = c.id) as returned
       from customers c where c.deleted_at is null order by c.created_at desc`
      ).map((row2) => ({
        id: row2.id,
        code: row2.code,
        name_ar: row2.name_ar,
        phone: row2.phone,
        opening_balance: row2.opening_balance,
        balance: (Number(row2.opening_balance) + Number(row2.invoiced) - Number(row2.returned)).toFixed(4)
      }));
    }
    insertCustomer(input) {
      const id = cryptoId();
      this.db.run(
        `insert into customers (id, code, name_ar, phone, opening_balance, deleted_at, created_at)
       values (?, ?, ?, ?, ?, null, ?)`,
        [id, input.code, input.name_ar, input.phone, input.opening_balance, (/* @__PURE__ */ new Date()).toISOString()]
      );
      return id;
    }
    updateCustomer(id, input) {
      this.db.run("update customers set name_ar = ?, phone = ?, opening_balance = ? where id = ?", [
        input.name_ar,
        input.phone,
        input.opening_balance,
        id
      ]);
    }
    customerCodeTaken(code) {
      return this.one("select id from customers where code = ?", [code]) !== null;
    }
    nextQuoteNo() {
      const row2 = this.one("select count(*) as n from quotes");
      return `QT-${String(Number(row2?.n ?? 0) + 1).padStart(4, "0")}`;
    }
    createQuote(input) {
      const id = cryptoId();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const total = input.lines.reduce((sum, line2) => sum + Number(line2.qty) * Number(line2.unitPrice), 0).toFixed(4);
      this.db.run("begin");
      try {
        this.db.run(
          `insert into quotes (id, doc_no, customer_id, status, quote_date, total, created_at)
         values (?, ?, ?, 'draft', ?, ?, ?)`,
          [id, this.nextQuoteNo(), input.customerId, now.slice(0, 10), total, now]
        );
        input.lines.forEach((line2, index) => {
          this.db.run(
            "insert into quote_lines (id, quote_id, item_id, qty, unit_price, sort_order) values (?, ?, ?, ?, ?, ?)",
            [cryptoId(), id, line2.itemId, line2.qty, line2.unitPrice, index]
          );
        });
        this.db.run("commit");
      } catch (error) {
        this.db.run("rollback");
        throw error;
      }
      return id;
    }
    quoteList() {
      return this.all(
        `select q.id, q.doc_no, c.name_ar as customer_name, q.status, q.quote_date, q.total
       from quotes q join customers c on c.id = q.customer_id order by q.created_at desc`
      );
    }
    quoteRow(id) {
      return this.one(
        `select q.id, q.doc_no, q.customer_id, c.name_ar as customer_name, q.status, q.quote_date, q.total
       from quotes q join customers c on c.id = q.customer_id where q.id = ?`,
        [id]
      );
    }
    quoteLines(quoteId) {
      return this.all(
        `select l.item_id, i.name_ar, l.qty, l.unit_price from quote_lines l join items i on i.id = l.item_id
       where l.quote_id = ? order by l.sort_order`,
        [quoteId]
      );
    }
    setQuoteStatus(quoteId, status) {
      this.db.run("update quotes set status = ? where id = ?", [status, quoteId]);
    }
    /** فاتورة بيع مربوطة بعميل وبوردية كاشير. */
    createCustomerInvoice(input) {
      const entryId = this.postEntry(input.entry);
      this.db.run(
        `insert into sales_invoices (id, doc_no, invoice_date, item_id, qty, unit_price, total, cogs, entry_id, customer_id, shift_id, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [input.invoiceId, input.docNo, input.date, input.itemId, input.qty, input.unitPrice, input.total, input.cogs, entryId, input.customerId, input.shiftId, (/* @__PURE__ */ new Date()).toISOString()]
      );
      return entryId;
    }
    openShift(openingCash) {
      const open = this.one("select id from shifts where status = 'open'");
      if (open) throw new DomainFail("SHIFT_OPEN", "\u0641\u064A\u0647 \u0648\u0631\u062F\u064A\u0629 \u0645\u0641\u062A\u0648\u062D\u0629 \u0628\u0627\u0644\u0641\u0639\u0644\u060C \u0627\u0642\u0641\u0644\u0647\u0627 \u0627\u0644\u0623\u0648\u0644");
      const id = cryptoId();
      this.db.run(
        `insert into shifts (id, opened_at, opening_cash, closed_at, counted_cash, expected_cash, difference, status)
       values (?, ?, ?, null, null, null, null, 'open')`,
        [id, (/* @__PURE__ */ new Date()).toISOString(), openingCash]
      );
      return id;
    }
    currentShift() {
      return this.one("select id, opened_at, opening_cash, status from shifts where status = 'open'");
    }
    shiftSales(shiftId) {
      const row2 = this.one(
        "select coalesce(sum(cast(total as real)), 0) as total from sales_invoices where shift_id = ?",
        [shiftId]
      );
      return Number(row2?.total ?? 0).toFixed(4);
    }
    closeShift(input) {
      const shift2 = this.one("select opening_cash from shifts where id = ?", [input.shiftId]);
      if (!shift2) throw new DomainFail("SHIFT_NOT_FOUND", "\u0627\u0644\u0648\u0631\u062F\u064A\u0629 \u0645\u0634 \u0645\u0648\u062C\u0648\u062F\u0629");
      const expected = (Number(shift2.opening_cash) + Number(this.shiftSales(input.shiftId))).toFixed(4);
      const difference = (Number(input.countedCash) - Number(expected)).toFixed(4);
      this.db.run(
        `update shifts set closed_at = ?, counted_cash = ?, expected_cash = ?, difference = ?, status = 'closed' where id = ?`,
        [(/* @__PURE__ */ new Date()).toISOString(), input.countedCash, expected, difference, input.shiftId]
      );
      return { expected, difference };
    }
    shiftList() {
      return this.all("select * from shifts order by opened_at desc limit 30");
    }
    nextReturnNo() {
      const row2 = this.one("select count(*) as n from sales_returns");
      return `SR-${String(Number(row2?.n ?? 0) + 1).padStart(4, "0")}`;
    }
    createSalesReturn(input) {
      const entryId = this.postEntry(input.entry);
      const id = cryptoId();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      this.db.run(
        `insert into sales_returns (id, doc_no, invoice_id, customer_id, return_date, total, cogs, entry_id, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, this.nextReturnNo(), input.invoiceId, input.customerId, now.slice(0, 10), input.total, input.cogs, entryId, now]
      );
      this.db.run(
        "insert into sales_return_lines (id, return_id, item_id, qty, unit_price, unit_cost) values (?, ?, ?, ?, ?, ?)",
        [cryptoId(), id, input.itemId, input.qty, input.unitPrice, input.unitCost]
      );
      return id;
    }
    salesReturnList() {
      return this.all(
        `select r.id, r.doc_no, c.name_ar as customer_name, r.total, r.return_date
       from sales_returns r join customers c on c.id = r.customer_id order by r.created_at desc`
      );
    }
    /** فاتورة بيع بسطور: بتخصم كل سطر من المخزن وبتسجل قيد واحد متوازن. */
    createMultiLineInvoice(input) {
      const entryId = this.postEntry(input.entry);
      const first = input.lines[0];
      this.db.run(
        `insert into sales_invoices (id, op_id, doc_no, invoice_date, item_id, qty, unit_price, total, cogs, entry_id, customer_id, shift_id, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [input.invoiceId, `invoice:${input.invoiceId}`, input.docNo, input.date, first?.itemId ?? "", first?.qty ?? "0", first?.unitPrice ?? "0", input.total, input.cogs, entryId, input.customerId, input.shiftId, (/* @__PURE__ */ new Date()).toISOString()]
      );
      for (const line2 of input.lines) {
        this.db.run(
          `insert into sales_invoice_lines (id, invoice_id, item_id, qty, unit_price, unit_cost, line_total)
         values (?, ?, ?, ?, ?, ?, ?)`,
          [cryptoId(), input.invoiceId, line2.itemId, line2.qty, line2.unitPrice, line2.unitCost, line2.lineTotal]
        );
        this.postStock({
          opId: `invoice-out:${input.invoiceId}:${line2.itemId}`,
          itemId: line2.itemId,
          kind: "out",
          qty: line2.qty,
          unitCost: line2.unitCost,
          reason: `\u0628\u064A\u0639 \u0641\u0627\u062A\u0648\u0631\u0629 ${input.docNo}`
        });
      }
      return entryId;
    }
    invoiceLines(invoiceId) {
      return this.all(
        `select l.item_id, i.name_ar, l.qty, l.unit_price, l.line_total
       from sales_invoice_lines l join items i on i.id = l.item_id where l.invoice_id = ?`,
        [invoiceId]
      );
    }
    seedCostCenters() {
      const centres = [
        { code: "CC-PROD", name_ar: "\u0627\u0644\u0625\u0646\u062A\u0627\u062C" },
        { code: "CC-DIST", name_ar: "\u0627\u0644\u062A\u0648\u0632\u064A\u0639" },
        { code: "CC-ADMIN", name_ar: "\u0627\u0644\u0625\u062F\u0627\u0631\u0629" }
      ];
      for (const centre of centres) {
        const exists = this.one("select id from cost_centers where code = ?", [centre.code]);
        if (!exists) {
          this.db.run("insert into cost_centers (id, code, name_ar) values (?, ?, ?)", [cryptoId(), centre.code, centre.name_ar]);
        }
      }
    }
    costCenters() {
      return this.all("select id, code, name_ar from cost_centers order by code");
    }
    isPeriodClosed(date) {
      const period = date.slice(0, 7);
      return this.one("select id from period_closings where period = ?", [period]) !== null;
    }
    closedPeriods() {
      return this.all("select period, closed_at, entry_id from period_closings order by period desc");
    }
    recordPeriodClosing(period, entryId) {
      this.db.run("insert into period_closings (id, period, closed_at, entry_id) values (?, ?, ?, ?)", [
        cryptoId(),
        period,
        (/* @__PURE__ */ new Date()).toISOString(),
        entryId
      ]);
    }
    markEntryReversed(entryId, reversalEntryId) {
      this.db.run("update journal_entries set status = ?, reversed_by = ? where id = ?", [
        "reversed",
        reversalEntryId,
        entryId
      ]);
    }
    entryRow(entryId) {
      return this.one("select * from journal_entries where id = ?", [entryId]);
    }
    /** سطور القيود للتقارير، بأرقام دقيقة من غير تجميع في SQL. */
    ledgerLines(from, to) {
      const where = [];
      const params = [];
      if (from) {
        where.push("e.entry_date >= ?");
        params.push(from);
      }
      if (to) {
        where.push("e.entry_date <= ?");
        params.push(to);
      }
      return this.all(
        `select l.entry_id, e.entry_date, e.status, l.account_id, l.debit, l.credit, l.cost_center_id, e.source_doc_type
       from journal_lines l join journal_entries e on e.id = l.entry_id
       ${where.length > 0 ? `where ${where.join(" and ")}` : ""}
       order by e.entry_date`,
        params
      );
    }
  };
  var DomainFail = class extends Error {
    constructor(code, message) {
      super(message);
      this.code = code;
      this.name = "DomainFail";
    }
  };
  function cryptoId() {
    const c = globalThis.crypto;
    if (c && typeof c.randomUUID === "function") return c.randomUUID();
    return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  // ../../packages/services/src/costing/costing.ts
  var HUNDRED = parseDecimal("100", QTY_SCALE);
  function costStudy(input) {
    const warnings = [];
    if (input.separateWasteLine !== void 0 && input.separateWasteLine !== null && input.separateWasteLine !== "") {
      fail(
        "LOSS_DOUBLE_COUNTED",
        "\u0627\u0644\u0641\u0627\u0642\u062F \u0628\u064A\u062A\u062D\u0633\u0628 \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629: \u0625\u0645\u0627 \u0628\u064A\u0642\u0644\u0644 \u0639\u062F\u062F \u0627\u0644\u0642\u0637\u0639 \u0627\u0644\u0642\u0627\u0628\u0644\u0629 \u0644\u0644\u0628\u064A\u0639 \u0623\u0648 \u0628\u064A\u0628\u0642\u0649 \u0628\u0646\u062F \u062A\u0643\u0644\u0641\u0629 \u0645\u0633\u062A\u0642\u0644\u060C \u0645\u0634 \u0627\u0644\u0627\u062A\u0646\u064A\u0646",
        { separateWasteLine: input.separateWasteLine, lossPct: input.lossPct }
      );
    }
    const lossPct = parseDecimal(input.lossPct, QTY_SCALE, "lossPct");
    if (lossPct < BigInt(0) || lossPct >= HUNDRED) {
      fail("COST_INPUT_INVALID", "\u0646\u0633\u0628\u0629 \u0627\u0644\u0641\u0627\u0642\u062F \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0645\u0646 \u0635\u0641\u0631 \u0644\u0623\u0642\u0644 \u0645\u0646 \u0661\u0660\u0660", { lossPct: input.lossPct });
    }
    const batchBase = toBaseQty(input.batchQty, input.batchUnit).base;
    const pieceBase = toBaseQty(input.pieceQty, input.pieceUnit).base;
    if (pieceBase <= BigInt(0)) {
      fail("COST_INPUT_INVALID", "\u0648\u0632\u0646 \u0627\u0644\u0642\u0637\u0639\u0629 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631", { pieceQty: input.pieceQty });
    }
    const theoreticalPieces = Number(batchBase * BigInt(10) ** BigInt(QTY_SCALE) / (pieceBase * BigInt(10) ** BigInt(QTY_SCALE)));
    if (theoreticalPieces <= 0) {
      fail("COST_INPUT_INVALID", "\u0639\u062F\u062F \u0627\u0644\u0642\u0637\u0639 \u0627\u0644\u0646\u0638\u0631\u064A \u0637\u0644\u0639 \u0635\u0641\u0631", { batchQty: input.batchQty, pieceQty: input.pieceQty });
    }
    const piecesAfterLossMinor = divRound(
      BigInt(theoreticalPieces) * HUNDRED * (HUNDRED - lossPct) * BigInt(10) ** BigInt(QTY_SCALE),
      HUNDRED * HUNDRED
    );
    const piecesAfterLoss = formatDecimal(piecesAfterLossMinor, QTY_SCALE);
    const materialCostsList = [];
    for (const line2 of input.materials) {
      const qtyMinor = parseDecimal(line2.qty, QTY_SCALE, `${line2.itemId}.qty`);
      const per = line2.per ?? line2.unit;
      const qtyInPriceUnit = per === line2.unit ? qtyMinor : parseDecimal(
        convertQty({
          qty: line2.qty,
          from: line2.unit,
          to: per,
          density: line2.densityGPerMl ?? null,
          itemId: line2.itemId
        }),
        QTY_SCALE,
        "qty"
      );
      const unitCost = parseDecimal(line2.unitCost, COST_OUTPUT_SCALE, `${line2.itemId}.unitCost`);
      materialCostsList.push(mulScaled(unitCost, COST_OUTPUT_SCALE, qtyInPriceUnit, QTY_SCALE, COST_OUTPUT_SCALE));
    }
    const materialsTotal = sumMinor(materialCostsList);
    const operatingList = input.operating.map((line2) => {
      const amount = parseDecimal(line2.amount, COST_OUTPUT_SCALE, `${line2.name}.amount`);
      if (amount < BigInt(0)) fail("COST_INPUT_INVALID", `\u0642\u064A\u0645\u0629 ${line2.name} \u0645\u0627 \u062A\u0643\u0648\u0646\u0634 \u0633\u0627\u0644\u0628\u0629`);
      return amount;
    });
    const operatingTotal = sumMinor(operatingList);
    const perPiece = parseDecimal(input.packaging.bottlePrice, COST_OUTPUT_SCALE, "bottlePrice") + parseDecimal(input.packaging.capPrice, COST_OUTPUT_SCALE, "capPrice") + parseDecimal(input.packaging.stickerPrice, COST_OUTPUT_SCALE, "stickerPrice");
    const packagingCost = moneyTimesQty(perPiece, piecesAfterLossMinor);
    const piecesPerCarton = parseDecimal(input.carton.piecesPerCarton, QTY_SCALE, "piecesPerCarton");
    if (piecesPerCarton <= BigInt(0)) {
      fail("COST_INPUT_INVALID", "\u0639\u062F\u062F \u0627\u0644\u0639\u0628\u0648\u0627\u062A \u0641\u064A \u0627\u0644\u0643\u0631\u062A\u0648\u0646\u0629 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631");
    }
    const cartonPrice = parseDecimal(input.carton.cartonPrice, COST_OUTPUT_SCALE, "cartonPrice");
    const cartonShare = divRound(cartonPrice * BigInt(10) ** BigInt(QTY_SCALE), piecesPerCarton);
    const packingCost = moneyTimesQty(cartonShare, piecesAfterLossMinor);
    const extraExpenses = parseDecimal(input.extraExpenses, COST_OUTPUT_SCALE, "extraExpenses");
    const tax = parseDecimal(input.nonDeductibleTax, COST_OUTPUT_SCALE, "nonDeductibleTax");
    const batchTotal = materialsTotal + operatingTotal + packagingCost + packingCost + extraExpenses + tax;
    const costPerPiece = divScaled(batchTotal, COST_OUTPUT_SCALE, piecesAfterLossMinor, QTY_SCALE, COST_OUTPUT_SCALE);
    const pricingPct = parseDecimal(input.pricing.pct, QTY_SCALE, "pricing.pct");
    if (pricingPct < BigInt(0)) {
      fail("COST_INPUT_INVALID", "\u0646\u0633\u0628\u0629 \u0627\u0644\u0631\u0628\u062D \u0645\u0627 \u062A\u0643\u0648\u0646\u0634 \u0633\u0627\u0644\u0628\u0629");
    }
    let suggestedPrice;
    if (input.pricing.mode === "margin") {
      if (pricingPct >= HUNDRED) {
        fail("COST_INPUT_INVALID", "\u0627\u0644\u0647\u0627\u0645\u0634 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0623\u0642\u0644 \u0645\u0646 \u0661\u0660\u0660\u066A", { pct: input.pricing.pct });
      }
      suggestedPrice = divRound(costPerPiece * BigInt(100) * BigInt(10) ** BigInt(QTY_SCALE), HUNDRED - pricingPct);
    } else {
      suggestedPrice = divRound(costPerPiece * (HUNDRED + pricingPct), HUNDRED);
    }
    const profitPerPiece = suggestedPrice - costPerPiece;
    const batchProfit = moneyTimesQty(profitPerPiece, piecesAfterLossMinor);
    const marginPct = divRound(profitPerPiece * HUNDRED, suggestedPrice);
    const markupPct = divRound(profitPerPiece * HUNDRED, costPerPiece);
    for (const operatingLine of input.operating) {
      if (operatingLine.isDepreciation === true && operatingLine.behaviour === "variable") {
        fail(
          "DEPRECIATION_NOT_VARIABLE",
          `\u0627\u0644\u0625\u0647\u0644\u0627\u0643 \u0645\u0634 \u062A\u0643\u0644\u0641\u0629 \u0645\u062A\u063A\u064A\u0631\u0629: ${operatingLine.name} \u0644\u0627\u0632\u0645 \u064A\u0628\u0642\u0649 \u062B\u0627\u0628\u062A\u060C \u0648\u062D\u0635\u062A\u0647 \u0627\u0644\u0634\u0647\u0631\u064A\u0629 \u062A\u062A\u062D\u0637 \u0641\u064A \u0627\u0644\u062A\u0643\u0627\u0644\u064A\u0641 \u0627\u0644\u062B\u0627\u0628\u062A\u0629`,
          { name: operatingLine.name }
        );
      }
    }
    const unclassified = input.operating.filter((line2) => line2.behaviour === null).map((line2) => line2.name);
    let variableCostPerPiece = null;
    let breakEven = null;
    if (unclassified.length > 0) {
      warnings.push(`\u062A\u0635\u0646\u064A\u0641 \u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0646\u0627\u0642\u0635: ${unclassified.join(", ")}\u060C \u0646\u0642\u0637\u0629 \u0627\u0644\u062A\u0639\u0627\u062F\u0644 \u0645\u0634 \u0645\u062D\u0633\u0648\u0628\u0629`);
    } else {
      const variableOperating = input.operating.reduce(
        (total, line2, index) => line2.behaviour === "variable" ? total + operatingList[index] : total,
        BigInt(0)
      );
      const fixedBatch = input.operating.reduce(
        (total, line2, index) => line2.behaviour === "fixed" ? total + operatingList[index] : total,
        BigInt(0)
      );
      if (fixedBatch > BigInt(0)) {
        warnings.push("\u0628\u0646\u0648\u062F \u062B\u0627\u0628\u062A\u0629 \u0639\u0644\u0649 \u0627\u0644\u062F\u0641\u0639\u0629 \u0645\u0634 \u062F\u0627\u062E\u0644\u0629 \u0641\u064A \u0627\u0644\u062A\u0643\u0627\u0644\u064A\u0641 \u0627\u0644\u062B\u0627\u0628\u062A\u0629 \u0627\u0644\u0634\u0647\u0631\u064A\u0629\u060C \u0636\u064A\u0641\u0647\u0627 \u0647\u0646\u0627\u0643 \u0644\u0648 \u0647\u064A \u0634\u0647\u0631\u064A\u0629");
      }
      const extraIsVariable = input.extraBehaviour === "variable" ? extraExpenses : BigInt(0);
      const variableTotal = materialsTotal + packagingCost + packingCost + variableOperating + extraIsVariable;
      variableCostPerPiece = formatDecimal(
        divScaled(variableTotal, COST_OUTPUT_SCALE, piecesAfterLossMinor, QTY_SCALE, COST_OUTPUT_SCALE),
        COST_OUTPUT_SCALE
      );
      if (input.fixedCostsMonthly !== void 0) {
        const fixed = parseDecimal(input.fixedCostsMonthly, COST_OUTPUT_SCALE, "fixedCostsMonthly");
        const variableMinor = parseDecimal(variableCostPerPiece, COST_OUTPUT_SCALE);
        const postedPrice = parseDecimal(
          roundMoney(formatDecimal(suggestedPrice, COST_OUTPUT_SCALE)),
          COST_OUTPUT_SCALE
        );
        const contribution = postedPrice - variableMinor;
        if (contribution <= BigInt(0)) {
          warnings.push("\u0633\u0639\u0631 \u0627\u0644\u0628\u064A\u0639 \u0645\u0634 \u0628\u064A\u063A\u0637\u064A \u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0645\u062A\u063A\u064A\u0631\u0629\u060C \u0645\u0641\u064A\u0634 \u0646\u0642\u0637\u0629 \u062A\u0639\u0627\u062F\u0644");
        } else {
          const unitsBig = (fixed + contribution - BigInt(1)) / contribution;
          breakEven = {
            contributionPerPiece: formatDecimal(contribution, COST_OUTPUT_SCALE),
            units: Number(unitsBig),
            revenue: formatDecimal(moneyTimesQty(postedPrice, unitsBig * BigInt(10) ** BigInt(QTY_SCALE)), COST_OUTPUT_SCALE)
          };
        }
      }
    }
    return {
      theoreticalPieces,
      piecesAfterLoss,
      materialsTotal: formatDecimal(materialsTotal, COST_OUTPUT_SCALE),
      operatingTotal: formatDecimal(operatingTotal, COST_OUTPUT_SCALE),
      packagingCost: formatDecimal(packagingCost, COST_OUTPUT_SCALE),
      packingCost: formatDecimal(packingCost, COST_OUTPUT_SCALE),
      extraExpenses: formatDecimal(extraExpenses, COST_OUTPUT_SCALE),
      nonDeductibleTax: formatDecimal(tax, COST_OUTPUT_SCALE),
      batchTotal: formatDecimal(batchTotal, COST_OUTPUT_SCALE),
      costPerPiece: formatDecimal(costPerPiece, COST_OUTPUT_SCALE),
      costPerPieceMoney: roundMoney(formatDecimal(costPerPiece, COST_OUTPUT_SCALE)),
      suggestedPrice: formatDecimal(suggestedPrice, COST_OUTPUT_SCALE),
      suggestedPriceMoney: roundMoney(formatDecimal(suggestedPrice, COST_OUTPUT_SCALE)),
      profitPerPiece: formatDecimal(profitPerPiece, COST_OUTPUT_SCALE),
      batchProfit: formatDecimal(batchProfit, COST_OUTPUT_SCALE),
      marginPct: formatDecimal(marginPct, QTY_SCALE),
      markupPct: formatDecimal(markupPct, QTY_SCALE),
      variableCostPerPiece,
      breakEven,
      warnings
    };
  }
  function costOfSales(qty2, unitCostStored) {
    const quantity = parseDecimal(qty2, QTY_SCALE, "qty");
    const unitCost = parseDecimal(unitCostStored, COST_OUTPUT_SCALE, "unitCost");
    if (quantity <= BigInt(0)) {
      fail("COST_INPUT_INVALID", "\u0627\u0644\u0643\u0645\u064A\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631", { qty: qty2 });
    }
    if (unitCost < BigInt(0)) {
      fail("COST_INPUT_INVALID", "\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0648\u062D\u062F\u0629 \u0645\u0627 \u062A\u0643\u0648\u0646\u0634 \u0633\u0627\u0644\u0628\u0629", { unitCost: unitCostStored });
    }
    return formatDecimal(moneyTimesQty(unitCost, quantity), COST_OUTPUT_SCALE);
  }

  // src/ui.ts
  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value === void 0 || value === null) continue;
      if (key === "class") el.className = String(value);
      else if (key === "dataset") Object.assign(el.dataset, value);
      else if (key in el) el[key] = value;
      else el.setAttribute(key, String(value));
    }
    for (const child of children) {
      if (child === null || child === void 0 || child === false) continue;
      el.append(typeof child === "string" ? document.createTextNode(child) : child);
    }
    return el;
  }
  function uid() {
    const c = globalThis.crypto;
    if (c && typeof c.randomUUID === "function") return c.randomUUID();
    return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
  function money(value) {
    if (value === null || value === void 0 || value === "") return "-";
    const n = Number(value);
    if (!Number.isFinite(n)) return String(value);
    return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function qty(value) {
    if (value === null || value === void 0 || value === "") return "-";
    const n = Number(value);
    if (!Number.isFinite(n)) return String(value);
    const fixed = n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 3 });
    return fixed;
  }
  function pct(value) {
    if (value === null || value === void 0 || value === "") return "-";
    const n = Number(value);
    if (!Number.isFinite(n)) return String(value);
    return `${n.toLocaleString("en-US", { maximumFractionDigits: 4 })}%`;
  }
  var SVG_NS = "http://www.w3.org/2000/svg";
  function checkIcon() {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "check");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.5");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", "M4 12.5l5 5L20 6.5");
    svg.append(path);
    return svg;
  }
  function toast(message, bad = false) {
    const root = document.getElementById("toast-root");
    if (!root) return;
    root.replaceChildren();
    const node = h("div", { class: bad ? "toast bad" : "toast" });
    if (!bad) node.append(checkIcon());
    node.append(h("span", {}, message));
    root.append(node);
    window.setTimeout(() => node.remove(), bad ? 3800 : 1800);
  }
  function openSheet(options) {
    const root = document.getElementById("sheet-root");
    if (!root) throw new Error("sheet root missing");
    const close = () => {
      if (!backdrop.isConnected || backdrop.classList.contains("closing")) return;
      options.onClose?.();
      document.body.style.removeProperty("overflow");
      backdrop.classList.add("closing");
      window.setTimeout(() => backdrop.remove(), 130);
    };
    const closeButton = h("button", { class: "sheet-close", type: "button", title: "\u0625\u063A\u0644\u0627\u0642" }, "\u2715");
    closeButton.addEventListener("click", close);
    const sheet = h(
      "div",
      { class: "sheet", role: "dialog", "aria-modal": "true", "aria-label": options.title },
      h("div", { class: "sheet-head" }, h("h2", {}, options.title), closeButton),
      h("div", { class: "sheet-body" }, options.body),
      options.footer ? h("div", { class: "sheet-foot" }, options.footer) : null
    );
    const backdrop = h("div", { class: "sheet-backdrop" }, sheet);
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) close();
    });
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") close();
      },
      { once: true }
    );
    root.append(backdrop);
    document.body.style.overflow = "hidden";
    const firstInput = sheet.querySelector("input, select, textarea");
    firstInput?.focus({ preventScroll: true });
    return { close, element: sheet };
  }
  function confirmSheet(options) {
    return new Promise((resolve) => {
      let settled = false;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        resolve(value);
      };
      const cancel = h("button", { class: "btn btn-ghost btn-block", type: "button" }, "\u0631\u062C\u0648\u0639");
      const confirm = h(
        "button",
        { class: options.danger ? "btn btn-danger btn-block" : "btn btn-block", type: "button" },
        options.confirmLabel
      );
      const sheet = openSheet({
        title: options.title,
        body: h("p", { class: "muted" }, options.message),
        footer: h("div", {}, confirm, h("div", { style: "height:8px" }), cancel),
        onClose: () => finish(false)
      });
      cancel.addEventListener("click", () => {
        sheet.close();
        finish(false);
      });
      confirm.addEventListener("click", () => {
        finish(true);
        sheet.close();
      });
    });
  }
  function emptyState(options) {
    const node = h(
      "div",
      { class: "empty" },
      h("h2", {}, options.title),
      h("p", {}, options.message)
    );
    if (options.actionLabel && options.onAction) {
      const button = h("button", { class: "btn", type: "button" }, options.actionLabel);
      button.addEventListener("click", options.onAction);
      node.append(button);
    }
    return node;
  }
  function field(options) {
    const id = `f-${uid().slice(0, 8)}`;
    options.input.id = id;
    const node = h(
      "div",
      { class: "field" },
      h("label", { for: id }, options.label),
      options.input,
      options.hint ? h("span", { class: "field-hint" }, options.hint) : null,
      options.error ? h("span", { class: "field-error" }, options.error) : null
    );
    return node;
  }
  function textInput(options) {
    const input = h("input", {
      type: options.type ?? "text",
      value: options.value ?? "",
      placeholder: options.placeholder ?? "",
      autocomplete: "off"
    });
    if (options.inputmode) input.setAttribute("inputmode", options.inputmode);
    return input;
  }
  function select(options) {
    const el = h("select", {});
    for (const item of options.items) {
      el.append(h("option", { value: item.value, selected: item.value === options.value }, item.label));
    }
    if (options.value) el.value = options.value;
    return el;
  }
  function errorText(error) {
    if (error && typeof error === "object" && "message" in error) {
      return String(error.message);
    }
    return String(error);
  }
  function reducedMotion() {
    return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function initRipple() {
    if (typeof document === "undefined") return;
    document.addEventListener(
      "pointerdown",
      (event) => {
        const target = event.target;
        const button = target?.closest(".btn");
        if (!button || button.hasAttribute("disabled") || reducedMotion()) return;
        const rect = button.getBoundingClientRect();
        if (rect.width === 0) return;
        const size = Math.max(rect.width, rect.height);
        const dot = document.createElement("span");
        dot.className = "btn-ripple";
        dot.style.width = `${size}px`;
        dot.style.height = `${size}px`;
        dot.style.left = `${event.clientX - rect.left - size / 2}px`;
        dot.style.top = `${event.clientY - rect.top - size / 2}px`;
        button.append(dot);
        window.setTimeout(() => dot.remove(), 420);
      },
      { passive: true }
    );
  }
  function initRefusalWatch() {
    if (typeof MutationObserver === "undefined") return;
    const bounce = (host) => {
      if (reducedMotion()) return;
      host.classList.remove("shake", "flash-red");
      void host.offsetWidth;
      host.classList.add("shake", "flash-red");
      window.setTimeout(() => host.classList.remove("shake", "flash-red"), 620);
    };
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        const el = record.target;
        if (!el || typeof el.closest !== "function") continue;
        const isError = el.classList.contains("field-error") && !el.hidden && (el.textContent ?? "").trim().length > 0;
        const isBadToast = el.classList.contains("toast") && el.classList.contains("bad");
        if (!isError && !isBadToast) continue;
        const host = el.closest(".sheet") ?? el.closest(".card");
        if (host) bounce(host);
      }
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["hidden", "class"]
    });
  }
  var MONEY_SHAPE = /^-?\d{1,3}(,\d{3})*\.\d{2}$/;
  function animateNumbers(root) {
    if (reducedMotion() || !root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let current = walker.nextNode();
    while (current && nodes.length < 60) {
      const text = (current.nodeValue ?? "").trim();
      if (MONEY_SHAPE.test(text)) nodes.push(current);
      current = walker.nextNode();
    }
    for (const textNode of nodes) {
      const target = Number((textNode.nodeValue ?? "").replace(/,/g, ""));
      if (!Number.isFinite(target) || target === 0) continue;
      textNode.parentElement?.classList.add("num-live");
      const started = performance.now();
      const step = (now) => {
        const progress = Math.min(1, (now - started) / 260);
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = target * eased;
        textNode.nodeValue = value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        if (progress < 1) requestAnimationFrame(step);
        else textNode.nodeValue = target.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      };
      requestAnimationFrame(step);
    }
  }
  if (typeof document !== "undefined") {
    initRipple();
    initRefusalWatch();
  }

  // src/materials.ts
  var KINDS = [
    { value: "raw", label: "\u062E\u0627\u0645\u0629" },
    { value: "chemical", label: "\u0643\u064A\u0645\u0627\u0648\u064A\u0627\u062A" },
    { value: "fragrance", label: "\u0639\u0637\u0648\u0631" },
    { value: "packaging", label: "\u062A\u0639\u0628\u0626\u0629 \u0648\u062A\u063A\u0644\u064A\u0641" }
  ];
  var KIND_LABEL = {
    raw: "\u062E\u0627\u0645\u0629",
    chemical: "\u0643\u064A\u0645\u0627\u0648\u064A\u0627\u062A",
    fragrance: "\u0639\u0637\u0648\u0631",
    packaging: "\u062A\u0639\u0628\u0626\u0629 \u0648\u062A\u063A\u0644\u064A\u0641"
  };
  var UNIT_LABEL = {
    kg: "\u0643\u062C\u0645",
    g: "\u062C\u0645",
    mg: "\u0645\u0644\u062C\u0645",
    t: "\u0637\u0646",
    l: "\u0644\u062A\u0631",
    ml: "\u0645\u0644",
    pcs: "\u0642\u0637\u0639\u0629",
    m: "\u0645\u062A\u0631",
    m2: "\u0645\u062A\u0631 \u0645\u0631\u0628\u0639"
  };
  var MATERIAL_UNITS = ["kg", "g", "l", "ml", "pcs"];
  function unitLabel(code) {
    return UNIT_LABEL[code] ?? code;
  }
  function renderMaterials(ctx) {
    const materials = ctx.store.listMaterials();
    const wrapper = h("section", {});
    wrapper.append(
      h(
        "div",
        { class: "section-head" },
        h("h2", {}, "\u0627\u0644\u0623\u0635\u0646\u0627\u0641"),
        h("span", { class: "count-pill" }, `${materials.length} \u0635\u0646\u0641`)
      )
    );
    if (materials.length === 0) {
      wrapper.append(
        emptyState({
          title: "\u0644\u0633\u0647 \u0645\u0641\u064A\u0634 \u0645\u0648\u0627\u062F \u062E\u0627\u0645",
          message: "\u0627\u0628\u062F\u0623 \u0628\u0625\u0636\u0627\u0641\u0629 \u0623\u0648\u0644 \u062E\u0627\u0645\u0629: \u0627\u0633\u0645\u0647\u0627\u060C \u0648\u062D\u062F\u0629 \u0627\u0644\u0648\u0632\u0646\u060C \u0648\u0633\u0639\u0631 \u0627\u0644\u0643\u064A\u0644\u0648 \u0623\u0648 \u0627\u0644\u0644\u062A\u0631. \u0643\u0644 \u062D\u0627\u062C\u0629 \u0628\u062A\u062A\u062D\u0641\u0638 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643.",
          actionLabel: "\u0623\u0636\u0641 \u0623\u0648\u0644 \u062E\u0627\u0645\u0629",
          onAction: () => openMaterialSheet(ctx)
        })
      );
      return wrapper;
    }
    const list = h("ul", { class: "list" });
    for (const material of materials) {
      const row2 = h(
        "li",
        {},
        h(
          "button",
          { class: "row", type: "button" },
          h("span", { class: "row-avatar" }, material.name_ar.trim().charAt(0)),
          h(
            "span",
            { class: "row-body" },
            h("span", { class: "row-title" }, material.name_ar),
            h(
              "span",
              { class: "row-meta" },
              h("span", { class: "chip" }, material.code),
              h("span", { class: "chip chip-muted" }, KIND_LABEL[material.item_kind]),
              material.density_g_per_ml ? h("span", {}, `\u0643\u062B\u0627\u0641\u0629 ${qty(material.density_g_per_ml)}`) : null,
              material.track_expiry === 1 && material.shelf_life_days ? h("span", {}, `\u0635\u0644\u0627\u062D\u064A\u0629 ${material.shelf_life_days} \u064A\u0648\u0645`) : null
            )
          ),
          h(
            "span",
            { class: "row-end" },
            money(material.last_purchase_price),
            h("small", {}, `\u062C\u0646\u064A\u0647 / ${unitLabel(material.base_unit_id)}`)
          )
        )
      );
      row2.querySelector("button")?.addEventListener(
        "click",
        () => openMaterialSheet(ctx, material)
      );
      list.append(row2);
    }
    wrapper.append(list);
    return wrapper;
  }
  function openMaterialSheet(ctx, material) {
    const isEdit = material !== void 0;
    const state = {
      name: material?.name_ar ?? "",
      code: material?.code ?? nextCode(ctx.store),
      kind: material?.item_kind ?? "raw",
      unit: material?.base_unit_id ?? "kg",
      price: material?.last_purchase_price ?? "",
      density: material?.density_g_per_ml ?? "",
      minQty: material?.min_qty ?? "",
      trackExpiry: material?.track_expiry === 1,
      shelfLife: material?.shelf_life_days ? String(material.shelf_life_days) : ""
    };
    const nameInput = textInput({ value: state.name, placeholder: "\u0645\u062B\u0627\u0644: \u0633\u0644\u0641\u0648\u0646\u064A\u0643" });
    const codeInput = textInput({ value: state.code, placeholder: "RM-001" });
    const priceInput = textInput({ value: state.price, placeholder: "32.00", inputmode: "decimal" });
    const densityInput = textInput({
      value: state.density,
      placeholder: "1.05",
      inputmode: "decimal"
    });
    const minQtyInput = textInput({ value: state.minQty, placeholder: "20", inputmode: "decimal" });
    const shelfLifeInput = textInput({
      value: state.shelfLife,
      placeholder: "730",
      inputmode: "numeric"
    });
    const unitSelect = select({
      value: state.unit,
      items: MATERIAL_UNITS.map((code) => ({ value: code, label: unitLabel(code) }))
    });
    const kindSeg = h("div", { class: "seg", role: "group", "aria-label": "\u0646\u0648\u0639 \u0627\u0644\u0635\u0646\u0641" });
    for (const kind of KINDS) {
      const button = h(
        "button",
        { type: "button", "aria-pressed": String(kind.value === state.kind) },
        kind.label
      );
      button.addEventListener("click", () => {
        state.kind = kind.value;
        for (const sibling of Array.from(kindSeg.children)) {
          sibling.setAttribute("aria-pressed", String(sibling === button));
        }
      });
      kindSeg.append(button);
    }
    const shelfField = field({ label: "\u0645\u062F\u0629 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629 \u0628\u0627\u0644\u0623\u064A\u0627\u0645", input: shelfLifeInput });
    shelfField.hidden = !state.trackExpiry;
    const expiryCheckbox = h("input", { type: "checkbox", checked: state.trackExpiry });
    expiryCheckbox.addEventListener("change", () => {
      state.trackExpiry = expiryCheckbox.checked;
      shelfField.hidden = !state.trackExpiry;
    });
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    const body = h(
      "div",
      {},
      field({ label: "\u0627\u0633\u0645 \u0627\u0644\u062E\u0627\u0645\u0629", input: nameInput, hint: "\u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0644\u064A \u0647\u064A\u0638\u0647\u0631 \u0641\u064A \u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0627\u062A \u0648\u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631" }),
      field({ label: "\u0627\u0644\u0643\u0648\u062F", input: codeInput, hint: "\u0643\u0648\u062F \u0641\u0631\u064A\u062F \u0644\u0644\u0635\u0646\u0641" }),
      h("div", { class: "field" }, h("span", { class: "field-label" }, "\u0627\u0644\u0646\u0648\u0639"), kindSeg),
      field({ label: "\u0648\u062D\u062F\u0629 \u0627\u0644\u0648\u0632\u0646 \u0627\u0644\u0623\u0633\u0627\u0633\u064A\u0629", input: unitSelect, hint: "\u0627\u0644\u0623\u0633\u0639\u0627\u0631 \u0648\u0627\u0644\u0643\u0645\u064A\u0627\u062A \u0628\u062A\u062A\u0633\u062C\u0644 \u0628\u0627\u0644\u0648\u062D\u062F\u0629 \u062F\u064A" }),
      field({
        label: "\u0633\u0639\u0631 \u0622\u062E\u0631 \u0634\u0631\u0627\u0621 (\u062C\u0646\u064A\u0647 \u0644\u0644\u0648\u062D\u062F\u0629)",
        input: priceInput,
        hint: "\u0628\u064A\u062A\u063A\u064A\u0631 \u0628\u0627\u0644\u0634\u0631\u0627\u0621\u060C \u0645\u0634 \u0628\u062A\u0639\u062F\u064A\u0644 \u064A\u062F\u0648\u064A \u0628\u0639\u062F \u0627\u0644\u062A\u0631\u062D\u064A\u0644"
      }),
      field({
        label: "\u0627\u0644\u0643\u062B\u0627\u0641\u0629 (\u062C\u0631\u0627\u0645 \u0644\u0643\u0644 \u0645\u0644)\u060C \u0627\u062E\u062A\u064A\u0627\u0631\u064A",
        input: densityInput,
        hint: "\u0645\u0637\u0644\u0648\u0628\u0629 \u0628\u0633 \u0644\u0648 \u0647\u062A\u062D\u0648\u0651\u0644 \u0628\u064A\u0646 \u0627\u0644\u0648\u0632\u0646 \u0648\u0627\u0644\u062D\u062C\u0645"
      }),
      field({ label: "\u062D\u062F \u0627\u0644\u0637\u0644\u0628 \u0627\u0644\u0623\u062F\u0646\u0649", input: minQtyInput, hint: "\u0627\u062E\u062A\u064A\u0627\u0631\u064A\u060C \u0628\u064A\u062A\u0646\u0628\u0651\u0647 \u0639\u0646\u062F\u0647 \u0641\u064A \u0627\u0644\u0645\u062E\u0632\u0648\u0646" }),
      h("label", { class: "switch" }, expiryCheckbox, h("span", {}, "\u0628\u062A\u062A\u0628\u0639 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629")),
      shelfField,
      errorLine
    );
    const saveButton = h("button", { class: "btn btn-block", type: "submit" }, isEdit ? "\u062D\u0641\u0638 \u0627\u0644\u062A\u0639\u062F\u064A\u0644" : "\u062D\u0641\u0638 \u0627\u0644\u062E\u0627\u0645\u0629");
    const footer = h("div", {});
    footer.append(saveButton);
    if (isEdit) {
      const deleteButton = h("button", { class: "btn btn-danger btn-block", type: "button" }, "\u062D\u0630\u0641 \u0627\u0644\u0635\u0646\u0641");
      deleteButton.addEventListener("click", async () => {
        const used = ctx.store.materialUsedInFormulas(material.id);
        if (used > 0) {
          toast("\u0627\u0644\u0635\u0646\u0641 \u0645\u0633\u062A\u062E\u062F\u0645 \u0641\u064A \u062A\u0631\u0643\u064A\u0628\u0629\u060C \u0627\u0634\u064A\u0644\u0647 \u0645\u0646 \u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629 \u0627\u0644\u0623\u0648\u0644", true);
          return;
        }
        const confirmed = await confirmSheet({
          title: "\u062D\u0630\u0641 \u0627\u0644\u0635\u0646\u0641",
          message: `\u0647\u064A\u062A\u0634\u0627\u0644 ${material.name_ar} \u0645\u0646 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0645\u0648\u0627\u062F \u0627\u0644\u062E\u0627\u0645. \u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0627\u062A \u0627\u0644\u0644\u064A \u0641\u064A\u0647 \u0645\u0634 \u0647\u062A\u062A\u0623\u062B\u0631 \u0644\u0623\u0646\u0647 \u0645\u0634 \u0645\u0633\u062A\u062E\u062F\u0645 \u0641\u064A\u0647\u0627.`,
          confirmLabel: "\u0627\u062D\u0630\u0641",
          danger: true
        });
        if (!confirmed) return;
        ctx.store.softDeleteMaterial(material.id);
        await ctx.store.persist();
        sheet.close();
        ctx.refresh();
        toast("\u0627\u062A\u062D\u0630\u0641 \u0645\u0646 \u0627\u0644\u0642\u0627\u0626\u0645\u0629");
      });
      footer.append(h("div", { style: "height:8px" }), deleteButton);
    }
    const form = h("form", {});
    form.append(body);
    saveButton.addEventListener("click", () => form.requestSubmit());
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const fail2 = (message) => {
        errorLine.textContent = message;
        errorLine.hidden = false;
        return;
      };
      errorLine.hidden = true;
      const name = nameInput.value.trim();
      const code = codeInput.value.trim().toUpperCase();
      if (name.length < 2) return fail2("\u0627\u0643\u062A\u0628 \u0627\u0633\u0645 \u0627\u0644\u062E\u0627\u0645\u0629");
      if (code.length < 1) return fail2("\u0627\u0643\u062A\u0628 \u0643\u0648\u062F \u0627\u0644\u0635\u0646\u0641");
      if (ctx.store.codeTaken(code, material?.id)) return fail2("\u0627\u0644\u0643\u0648\u062F \u062F\u0647 \u0645\u0633\u062A\u062E\u062F\u0645 \u0641\u064A \u0635\u0646\u0641 \u062A\u0627\u0646\u064A");
      const price = normalize(priceInput.value, 4);
      if (price === null) return fail2("\u0633\u0639\u0631 \u0627\u0644\u0634\u0631\u0627\u0621 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0631\u0642\u0645\u060C \u0645\u062B\u0627\u0644 32.00");
      const density = densityInput.value.trim() === "" ? null : normalize(densityInput.value, 6);
      if (densityInput.value.trim() !== "" && density === null) return fail2("\u0627\u0644\u0643\u062B\u0627\u0641\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645\u060C \u0645\u062B\u0627\u0644 1.05");
      if (density !== null && Number(density) <= 0) return fail2("\u0627\u0644\u0643\u062B\u0627\u0641\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631");
      const minQty = minQtyInput.value.trim() === "" ? null : normalize(minQtyInput.value, 3);
      if (minQtyInput.value.trim() !== "" && minQty === null) return fail2("\u062D\u062F \u0627\u0644\u0637\u0644\u0628 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0631\u0642\u0645");
      const shelfLife = state.trackExpiry && shelfLifeInput.value.trim() !== "" ? Number.parseInt(shelfLifeInput.value, 10) : null;
      if (state.trackExpiry && shelfLifeInput.value.trim() !== "" && !Number.isFinite(shelfLife)) {
        return fail2("\u0645\u062F\u0629 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0639\u062F\u062F \u0623\u064A\u0627\u0645");
      }
      const payload = {
        code,
        name_ar: name,
        item_kind: state.kind,
        base_unit_id: unitSelect.value,
        last_purchase_price: price,
        min_qty: minQty,
        density_g_per_ml: density,
        track_expiry: state.trackExpiry ? 1 : 0,
        shelf_life_days: state.trackExpiry ? shelfLife : null
      };
      try {
        if (isEdit) ctx.store.updateMaterial(material.id, payload);
        else ctx.store.insertMaterial(payload);
        await ctx.store.persist();
      } catch (error) {
        return fail2(errorText(error));
      }
      sheet.close();
      ctx.refresh();
      toast(isEdit ? "\u0627\u0644\u062A\u0639\u062F\u064A\u0644 \u0627\u062A\u062D\u0641\u0638" : "\u0627\u0644\u062E\u0627\u0645\u0629 \u0627\u062A\u0636\u0627\u0641\u062A");
    });
    const sheet = openSheet({
      title: isEdit ? "\u062A\u0639\u062F\u064A\u0644 \u062E\u0627\u0645\u0629" : "\u062E\u0627\u0645\u0629 \u062C\u062F\u064A\u062F\u0629",
      body: form,
      footer
    });
  }
  function normalize(raw, scale) {
    const text = raw.trim().replace(/,/g, ".");
    if (!/^\d+(\.\d+)?$/.test(text)) return null;
    if (scale === 4) return roundCost(text);
    if (scale === 3) return roundQty(text);
    const [whole, fraction = ""] = text.split(".");
    return `${whole}.${(fraction + "000000").slice(0, 6)}`;
  }
  function nextCode(store2) {
    const count = store2.countMaterials();
    return `RM-${String(count + 1).padStart(3, "0")}`;
  }

  // src/formulas.ts
  var KINDS2 = [
    { value: "detergent", label: "\u0645\u0646\u0638\u0641\u0627\u062A" },
    { value: "cosmetic", label: "\u0645\u0633\u062A\u062D\u0636\u0631\u0627\u062A" },
    { value: "perfume", label: "\u0639\u0637\u0648\u0631" }
  ];
  var KIND_LABEL2 = {
    detergent: "\u0645\u0646\u0638\u0641\u0627\u062A",
    cosmetic: "\u0645\u0633\u062A\u062D\u0636\u0631\u0627\u062A",
    perfume: "\u0639\u0637\u0648\u0631"
  };
  function renderFormulas(ctx) {
    const formulas = ctx.store.listFormulas();
    const wrapper = h("section", {});
    wrapper.append(
      h(
        "div",
        { class: "section-head" },
        h("h2", {}, "\u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0627\u062A"),
        h("span", { class: "count-pill" }, `${formulas.length} \u062A\u0631\u0643\u064A\u0628\u0629`)
      )
    );
    if (formulas.length === 0) {
      const hasMaterials = ctx.store.countMaterials() > 0;
      wrapper.append(
        emptyState({
          title: "\u0644\u0633\u0647 \u0645\u0641\u064A\u0634 \u062A\u0631\u0643\u064A\u0628\u0627\u062A",
          message: hasMaterials ? "\u0627\u0639\u0645\u0644 \u062A\u0631\u0643\u064A\u0628\u0629 \u0645\u0646 \u0627\u0644\u0645\u0648\u0627\u062F \u0627\u0644\u062E\u0627\u0645 \u0627\u0644\u0644\u064A \u0639\u0646\u062F\u0643: \u062D\u0637 \u0627\u0644\u0646\u0633\u0628\u060C \u0648\u0644\u0627\u0632\u0645 \u062A\u062C\u0645\u0639 \u0661\u0660\u0660\u066A\u060C \u0648\u0628\u0639\u062F\u0647\u0627 \u062A\u062D\u062C\u0645\u0647\u0627 \u0644\u0623\u064A \u0648\u0632\u0646 \u0648\u062A\u0634\u0648\u0641 \u062A\u0643\u0644\u0641\u062A\u0647\u0627." : "\u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629 \u0628\u062A\u062A\u0628\u0646\u064A \u0645\u0646 \u0627\u0644\u0645\u0648\u0627\u062F \u0627\u0644\u062E\u0627\u0645. \u0623\u0636\u0641 \u062E\u0627\u0645\u0627\u062A \u0627\u0644\u0623\u0648\u0644 \u0645\u0646 \u062A\u0628\u0648\u064A\u0628 \u0627\u0644\u0645\u0648\u0627\u062F \u0627\u0644\u062E\u0627\u0645\u060C \u0648\u0628\u0639\u062F\u0647\u0627 \u0627\u0639\u0645\u0644 \u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629.",
          actionLabel: hasMaterials ? "\u062A\u0631\u0643\u064A\u0628\u0629 \u062C\u062F\u064A\u062F\u0629" : "\u0631\u0648\u062D \u0644\u0644\u0645\u0648\u0627\u062F \u0627\u0644\u062E\u0627\u0645",
          onAction: hasMaterials ? () => openFormulaSheet(ctx) : () => {
            window.location.hash = "#/materials";
          }
        })
      );
      return wrapper;
    }
    const list = h("ul", { class: "list" });
    for (const formula of formulas) {
      const total = Number(formula.total_pct);
      const row2 = h(
        "li",
        {},
        h(
          "button",
          { class: "row", type: "button" },
          h("span", { class: "row-avatar" }, formula.name_ar.trim().charAt(0)),
          h(
            "span",
            { class: "row-body" },
            h("span", { class: "row-title" }, formula.name_ar),
            h(
              "span",
              { class: "row-meta" },
              h("span", { class: "chip" }, KIND_LABEL2[formula.formula_kind]),
              h("span", { class: "chip chip-muted" }, `\u0625\u0635\u062F\u0627\u0631 ${formula.version_no}`),
              h("span", {}, `${formula.lines} \u0645\u0643\u0648\u0651\u0646`),
              Math.abs(total - 100) > 1e-4 ? h("span", { class: "chip chip-muted" }, "\u0627\u0644\u0646\u0633\u0628 \u0645\u0634 \u0661\u0660\u0660\u066A") : null
            )
          ),
          h("span", { class: "row-end" }, pct(total), h("small", {}, "\u0645\u0646 \u0627\u0644\u0648\u0632\u0646"))
        )
      );
      row2.querySelector("button")?.addEventListener("click", () => ctx.openFormula(formula.id));
      list.append(row2);
    }
    wrapper.append(list);
    return wrapper;
  }
  function openFormulaSheet(ctx) {
    const materials = ctx.store.listMaterials();
    if (materials.length === 0) {
      toast("\u0623\u0636\u0641 \u0645\u0648\u0627\u062F \u062E\u0627\u0645 \u0627\u0644\u0623\u0648\u0644", true);
      return;
    }
    const nameInput = textInput({ placeholder: "\u0645\u062B\u0627\u0644: \u0633\u0627\u0626\u0644 \u063A\u0633\u064A\u0644 \u0627\u0644\u0623\u0637\u0628\u0627\u0642" });
    const codeInput = textInput({ value: nextFormulaCode(ctx.store), placeholder: "FRM-001" });
    const lines = [];
    const kind = { value: "detergent" };
    const kindSeg = h("div", { class: "seg", role: "group", "aria-label": "\u0646\u0648\u0639 \u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629" });
    for (const item of KINDS2) {
      const button = h("button", { type: "button", "aria-pressed": String(item.value === kind.value) }, item.label);
      button.addEventListener("click", () => {
        kind.value = item.value;
        for (const sibling of Array.from(kindSeg.children)) {
          sibling.setAttribute("aria-pressed", String(sibling === button));
        }
      });
      kindSeg.append(button);
    }
    const linesBox = h("div", { class: "comp" });
    const totalBar = h("div", { class: "total-bar" });
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    const picker = h("div", { class: "comp" });
    const search = textInput({ placeholder: "\u062F\u0648\u0651\u0631 \u0639\u0644\u0649 \u062E\u0627\u0645\u0629\u2026" });
    search.addEventListener("input", () => renderPicker(search.value.trim()));
    function renderPicker(term) {
      picker.replaceChildren();
      const available = materials.filter(
        (material) => !lines.some((line2) => line2.itemId === material.id) && (term === "" || material.name_ar.includes(term) || material.code.includes(term.toUpperCase()))
      );
      if (available.length === 0) {
        picker.append(h("p", { class: "muted" }, lines.length === materials.length ? "\u0643\u0644 \u0627\u0644\u062E\u0627\u0645\u0627\u062A \u0627\u062A\u0636\u0627\u0641\u062A" : "\u0645\u0641\u064A\u0634 \u0646\u062A\u064A\u062C\u0629"));
        return;
      }
      for (const material of available) {
        const button = h(
          "button",
          { class: "row", type: "button" },
          h("span", { class: "row-avatar" }, material.name_ar.trim().charAt(0)),
          h(
            "span",
            { class: "row-body" },
            h("span", { class: "row-title" }, material.name_ar),
            h(
              "span",
              { class: "row-meta" },
              h("span", { class: "chip chip-muted" }, `${money(material.last_purchase_price)} / ${unitLabel(material.base_unit_id)}`)
            )
          ),
          h("span", { class: "row-end" }, "+")
        );
        button.addEventListener("click", () => {
          lines.push({ itemId: material.id, pct: "", isUpToHundred: false });
          renderLines();
          renderPicker(search.value.trim());
        });
        picker.append(button);
      }
    }
    function materialOf(itemId) {
      return materials.find((material) => material.id === itemId);
    }
    function renderLines() {
      linesBox.replaceChildren();
      if (lines.length === 0) {
        linesBox.append(h("p", { class: "muted" }, "\u0627\u062E\u062A\u0627\u0631 \u0627\u0644\u062E\u0627\u0645\u0627\u062A \u0645\u0646 \u062A\u062D\u062A\u060C \u0648\u0643\u0644 \u062E\u0627\u0645\u0629 \u0627\u0643\u062A\u0628 \u0646\u0633\u0628\u062A\u0647\u0627 \u0645\u0646 \u0627\u0644\u0648\u0632\u0646."));
      }
      lines.forEach((line2, index) => {
        const material = materialOf(line2.itemId);
        if (!material) return;
        const pctInput = textInput({
          value: line2.isUpToHundred ? "" : line2.pct,
          placeholder: line2.isUpToHundred ? "\u0627\u0644\u0628\u0627\u0642\u064A" : "0",
          inputmode: "decimal"
        });
        pctInput.classList.add("pct-input");
        if (line2.isUpToHundred) pctInput.disabled = true;
        pctInput.addEventListener("input", () => {
          line2.pct = pctInput.value;
          updateTotal();
        });
        const upToButton = h(
          "button",
          {
            class: line2.isUpToHundred ? "comp-mini on" : "comp-mini",
            type: "button",
            title: "\u064A\u0627\u062E\u062F \u0627\u0644\u0628\u0627\u0642\u064A \u0644\u062D\u062F 100%",
            "aria-pressed": String(line2.isUpToHundred)
          },
          "\u066A"
        );
        upToButton.addEventListener("click", () => {
          lines.forEach((other) => other.isUpToHundred = false);
          line2.isUpToHundred = true;
          renderLines();
        });
        const removeButton = h("button", { class: "comp-del", type: "button", title: "\u0634\u064A\u0644" }, "\xD7");
        removeButton.addEventListener("click", () => {
          lines.splice(index, 1);
          renderLines();
          renderPicker(search.value.trim());
        });
        linesBox.append(
          h(
            "div",
            { class: "comp-row" },
            h(
              "span",
              { class: "comp-name" },
              material.name_ar,
              h("small", {}, `${unitLabel(material.base_unit_id)}${line2.isUpToHundred ? " \u2022 \u064A\u0627\u062E\u062F \u0627\u0644\u0628\u0627\u0642\u064A" : ""}`)
            ),
            pctInput,
            h("span", { style: "display:flex;gap:4px" }, upToButton, removeButton)
          )
        );
      });
      updateTotal();
    }
    function totalOf() {
      return lines.reduce((sum, line2) => line2.isUpToHundred ? sum : sum + (Number(line2.pct) || 0), 0);
    }
    function buildVersion() {
      return {
        formulaId: "new",
        versionNo: 1,
        status: "draft",
        baseQty: "1000",
        baseUnit: "kg",
        yieldPct: "100",
        productDensityGPerMl: null,
        components: lines.map((line2) => ({
          itemId: line2.itemId,
          pct: normalize(line2.pct === "" ? "0" : line2.pct, 6) ?? "0.000000",
          unit: materialOf(line2.itemId)?.base_unit_id ?? "kg",
          isUpToHundred: line2.isUpToHundred,
          densityGPerMl: materialOf(line2.itemId)?.density_g_per_ml ?? null
        }))
      };
    }
    function updateTotal() {
      const total = totalOf();
      const hasUpTo = lines.some((line2) => line2.isUpToHundred);
      totalBar.className = "total-bar";
      if (lines.length === 0) {
        totalBar.textContent = "\u0645\u0641\u064A\u0634 \u0645\u0643\u0648\u0646\u0627\u062A \u0644\u0633\u0647";
        totalBar.classList.add("bad");
        return;
      }
      if (hasUpTo) {
        const rest = 100 - total;
        totalBar.textContent = `\u0627\u0644\u0645\u062C\u0645\u0648\u0639 ${pct(total)}\u060C \u0648\u0627\u0644\u0628\u0627\u0642\u064A ${pct(rest)} \u0644\u0644\u0645\u0643\u0648\u0651\u0646 \u0627\u0644\u0645\u0639\u0644\u064E\u0651\u0645`;
        totalBar.classList.add(rest > 0 ? "good" : "bad");
        return;
      }
      totalBar.textContent = `\u0627\u0644\u0645\u062C\u0645\u0648\u0639 ${pct(total)} \u0648\u0627\u0644\u0645\u0637\u0644\u0648\u0628 100%`;
      totalBar.classList.add(Math.abs(total - 100) <= 1e-4 ? "good" : "bad");
    }
    const saveButton = h("button", { class: "btn btn-block", type: "submit" }, "\u062D\u0641\u0638 \u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629");
    const form = h("form", {});
    form.append(
      field({ label: "\u0627\u0633\u0645 \u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629", input: nameInput }),
      field({ label: "\u0627\u0644\u0643\u0648\u062F", input: codeInput }),
      h("div", { class: "field" }, h("span", { class: "field-label" }, "\u0627\u0644\u0642\u0633\u0645"), kindSeg),
      h("div", { class: "section-head" }, h("h3", { style: "margin:0;font-size:13.5px;color:#475569" }, "\u0627\u0644\u0645\u0643\u0648\u0646\u0627\u062A \u0648\u0627\u0644\u0646\u0633\u0628")),
      linesBox,
      totalBar,
      field({ label: "\u0623\u0636\u0641 \u062E\u0627\u0645\u0629", input: search }),
      picker,
      errorLine
    );
    saveButton.addEventListener("click", () => form.requestSubmit());
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      errorLine.hidden = true;
      const fail2 = (message) => {
        errorLine.textContent = message;
        errorLine.hidden = false;
        return void 0;
      };
      const name = nameInput.value.trim();
      const code = codeInput.value.trim().toUpperCase();
      if (name.length < 2) return fail2("\u0627\u0643\u062A\u0628 \u0627\u0633\u0645 \u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629");
      if (code.length < 1) return fail2("\u0627\u0643\u062A\u0628 \u0643\u0648\u062F \u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629");
      if (ctx.store.codeTakenFormula(code)) return fail2("\u0627\u0644\u0643\u0648\u062F \u062F\u0647 \u0645\u0633\u062A\u062E\u062F\u0645 \u0641\u064A \u062A\u0631\u0643\u064A\u0628\u0629 \u062A\u0627\u0646\u064A\u0629");
      if (lines.length === 0) return fail2("\u0636\u064A\u0641 \u0645\u0643\u0648\u0651\u0646 \u0648\u0627\u062D\u062F \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644");
      for (const line2 of lines) {
        if (normalize(line2.pct === "" ? "0" : line2.pct, 6) === null) {
          return fail2(`\u0646\u0633\u0628\u0629 ${materialOf(line2.itemId)?.name_ar ?? ""} \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645`);
        }
        if (!line2.isUpToHundred && (Number(line2.pct) || 0) <= 0) {
          return fail2(`\u0627\u0643\u062A\u0628 \u0646\u0633\u0628\u0629 ${materialOf(line2.itemId)?.name_ar ?? ""}`);
        }
      }
      const version = buildVersion();
      try {
        assertPercentTotal(version);
      } catch (error) {
        return fail2(errorText(error));
      }
      const sumOthers = lines.filter((line2) => !line2.isUpToHundred).reduce((sum, line2) => sum + (Number(line2.pct) || 0), 0);
      const effectivePct = (line2) => {
        const value = line2.isUpToHundred ? 100 - sumOthers : Number(line2.pct) || 0;
        return normalize(value.toFixed(6), 6) ?? "0.000000";
      };
      try {
        ctx.store.createFormula({
          code,
          name_ar: name,
          formula_kind: kind.value,
          batch_size_qty: "1000.000000",
          batch_size_unit_id: "kg",
          lines: lines.map((line2) => ({
            item_id: line2.itemId,
            pct_by_weight: effectivePct(line2),
            unit_id: materialOf(line2.itemId)?.base_unit_id ?? "kg"
          }))
        });
        await ctx.store.persist();
      } catch (error) {
        return fail2(errorText(error));
      }
      sheet.close();
      ctx.refresh();
      toast("\u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629 \u0627\u062A\u062D\u0641\u0638\u062A");
    });
    renderPicker("");
    renderLines();
    const sheet = openSheet({
      title: "\u062A\u0631\u0643\u064A\u0628\u0629 \u062C\u062F\u064A\u062F\u0629",
      body: form,
      footer: h("div", {}, saveButton)
    });
  }
  function renderFormulaDetail(ctx, data) {
    const { formula, version, lines } = data;
    const materials = ctx.store.listMaterials();
    const materialOf = (id) => materials.find((item) => item.id === id);
    const wrapper = h("section", {});
    const versionOf2 = (density) => ({
      formulaId: formula.id,
      versionNo: version.version_no,
      status: "draft",
      baseQty: version.batch_size_qty,
      baseUnit: version.batch_size_unit_id,
      yieldPct: version.yield_pct,
      productDensityGPerMl: density,
      components: lines.map((line2) => ({
        itemId: line2.item_id,
        pct: line2.pct_by_weight,
        unit: line2.unit_id,
        densityGPerMl: materialOf(line2.item_id)?.density_g_per_ml ?? null
      }))
    });
    const prices = materials.map((material) => ({
      itemId: material.id,
      price: material.last_purchase_price,
      per: material.base_unit_id
    }));
    const compCard = h("div", { class: "card" }, h("h3", {}, `\u0627\u0644\u0645\u0643\u0648\u0646\u0627\u062A\u060C \u0625\u0635\u062F\u0627\u0631 ${version.version_no}`));
    const compList = h("div", { class: "kv" });
    for (const line2 of lines) {
      const material = materialOf(line2.item_id);
      compList.append(
        h(
          "div",
          {},
          h("dt", {}, material?.name_ar ?? "\u062E\u0627\u0645\u0629 \u0645\u062D\u0630\u0648\u0641\u0629"),
          h("dd", {}, `${pct(line2.pct_by_weight)} \xB7 ${unitLabel(line2.unit_id)}`)
        )
      );
    }
    compCard.append(compList);
    wrapper.append(compCard);
    const batchQty = textInput({ value: "1000", inputmode: "decimal" });
    const batchUnit = select({
      value: version.batch_size_unit_id,
      items: [
        { value: "kg", label: "\u0643\u062C\u0645" },
        { value: "l", label: "\u0644\u062A\u0631" }
      ]
    });
    const densityInput = textInput({ placeholder: "1.05", inputmode: "decimal" });
    const pieceWeight = textInput({ placeholder: "500", inputmode: "decimal" });
    const pieceUnit = select({ value: "g", items: [{ value: "g", label: "\u062C\u0645" }, { value: "kg", label: "\u0643\u062C\u0645" }] });
    const lossPct = textInput({ value: "2", inputmode: "decimal" });
    const scaledBox = h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u0643\u0645\u064A\u0627\u062A \u0628\u0639\u062F \u0627\u0644\u062A\u062D\u062C\u064A\u0645"));
    const scaledBody = h("div", {});
    scaledBox.append(scaledBody);
    const costCard = h("div", { class: "card card-cost" }, h("h3", {}, "\u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0645\u0646 \u0645\u062D\u0631\u0643 \u0627\u0644\u062A\u0643\u0627\u0644\u064A\u0641"));
    const costBody = h("div", {});
    costCard.append(costBody);
    const problem = h("div", { class: "warn" });
    problem.hidden = true;
    const recompute = () => {
      problem.hidden = true;
      scaledBody.replaceChildren();
      costBody.replaceChildren();
      const target = normalize(batchQty.value === "" ? "0" : batchQty.value, 3);
      if (target === null || Number(target) <= 0) {
        scaledBody.append(h("p", { class: "muted" }, "\u0627\u0643\u062A\u0628 \u0648\u0632\u0646 \u0627\u0644\u062F\u0641\u0639\u0629\u060C \u0645\u062B\u0627\u0644 1000 \u0643\u062C\u0645."));
        costBody.append(h("p", { class: "muted" }, "\u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0628\u062A\u0638\u0647\u0631 \u0628\u0639\u062F \u0645\u0627 \u062A\u062D\u062F\u062F \u0627\u0644\u062F\u0641\u0639\u0629."));
        return;
      }
      const density = densityInput.value.trim() === "" ? null : normalize(densityInput.value, 6);
      let scaled;
      try {
        scaled = scaleFormula(versionOf2(density), target, batchUnit.value);
      } catch (error) {
        problem.textContent = errorText(error);
        problem.hidden = false;
        return;
      }
      const table = h("div", { class: "kv" });
      for (const component of scaled.components) {
        const material = materialOf(component.itemId);
        table.append(
          h(
            "div",
            {},
            h("dt", {}, material?.name_ar ?? component.itemId),
            h("dd", {}, `${qty(component.qty)} ${unitLabel(component.unit)}`)
          )
        );
      }
      table.append(
        h(
          "div",
          { style: "border-top:1px solid #e2e8f0;padding-top:8px" },
          h("dt", {}, "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u062F\u0641\u0639\u0629"),
          h("dd", {}, `${qty(scaled.targetQty)} ${unitLabel(scaled.targetUnit)}`)
        )
      );
      scaledBody.append(table);
      if (scaled.note) scaledBody.append(h("p", { class: "muted", style: "margin:8px 0 0" }, scaled.note));
      let cost;
      try {
        cost = batchCost(versionOf2(density), target, batchUnit.value, prices);
      } catch (error) {
        problem.textContent = errorText(error);
        problem.hidden = false;
        return;
      }
      const total = h(
        "div",
        {},
        h("div", { class: "big-number" }, `${money(cost.total)} `, h("small", {}, "\u062C\u0646\u064A\u0647 \u062E\u0627\u0645\u0627\u062A")),
        h(
          "p",
          { class: "muted", style: "margin:4px 0 0" },
          cost.costPerKg ? `\u0627\u0644\u0643\u064A\u0644\u0648 ${money(cost.costPerKg)} \u062C\u0646\u064A\u0647` : "",
          cost.costPerKg && cost.costPerLitre ? " \xB7 " : "",
          cost.costPerLitre ? `\u0627\u0644\u0644\u062A\u0631 ${money(cost.costPerLitre)} \u062C\u0646\u064A\u0647` : ""
        )
      );
      costBody.append(total);
      if (!cost.costPerLitre) {
        costBody.append(
          h("p", { class: "muted", style: "margin:6px 0 0" }, "\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0644\u062A\u0631 \u0645\u0634 \u0645\u062D\u0633\u0648\u0628\u0629: \u0633\u062C\u0651\u0644 \u0643\u062B\u0627\u0641\u0629 \u0627\u0644\u0645\u0646\u062A\u062C.")
        );
      }
      const piece = normalize(pieceWeight.value === "" ? "0" : pieceWeight.value, 3);
      const loss = normalize(lossPct.value === "" ? "0" : lossPct.value, 3) ?? "0";
      if (piece !== null && Number(piece) > 0) {
        try {
          const study = costStudy({
            materials: cost.lines.map((line2) => ({
              itemId: line2.itemId,
              qty: line2.qty,
              unit: line2.unit,
              unitCost: line2.price,
              per: line2.per
            })),
            operating: [],
            packaging: { bottlePrice: "0", capPrice: "0", stickerPrice: "0" },
            carton: { piecesPerCarton: "1", cartonPrice: "0" },
            extraExpenses: "0",
            extraBehaviour: null,
            nonDeductibleTax: "0",
            batchQty: target,
            batchUnit: batchUnit.value,
            pieceQty: piece,
            pieceUnit: pieceUnit.value,
            lossPct: loss,
            pricing: { mode: "margin", pct: "0" }
          });
          costBody.append(
            h(
              "div",
              { style: "margin-top:10px;border-top:1px dashed #fde68a;padding-top:10px" },
              h(
                "div",
                { class: "kv" },
                h("div", {}, h("dt", {}, "\u0639\u062F\u062F \u0627\u0644\u0642\u0637\u0639 \u0628\u0639\u062F \u0627\u0644\u0641\u0627\u0642\u062F"), h("dd", {}, `${qty(study.piecesAfterLoss)} \u0642\u0637\u0639\u0629`)),
                h("div", {}, h("dt", {}, "\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0642\u0637\u0639\u0629 \u0645\u0646 \u0627\u0644\u062E\u0627\u0645\u0627\u062A"), h("dd", {}, `${money(study.costPerPieceMoney)} \u062C\u0646\u064A\u0647`))
              ),
              h(
                "p",
                { class: "muted", style: "margin:6px 0 0" },
                "\u0645\u0646 \u0627\u0644\u062E\u0627\u0645\u0627\u062A \u0641\u0642\u0637\u060C \u0628\u062F\u0648\u0646 \u062A\u0639\u0628\u0626\u0629 \u0623\u0648 \u062A\u0634\u063A\u064A\u0644."
              )
            )
          );
        } catch (error) {
          problem.textContent = errorText(error);
          problem.hidden = false;
        }
      }
    };
    for (const input of [batchQty, densityInput, pieceWeight, lossPct]) {
      input.addEventListener("input", recompute);
    }
    batchUnit.addEventListener("change", recompute);
    pieceUnit.addEventListener("change", recompute);
    wrapper.append(
      h(
        "div",
        { class: "card" },
        h("h3", {}, "\u0627\u0644\u062A\u062D\u062C\u064A\u0645"),
        h("div", { class: "field-row" }, field({ label: "\u0648\u0632\u0646 \u0627\u0644\u062F\u0641\u0639\u0629", input: batchQty }), field({ label: "\u0627\u0644\u0648\u062D\u062F\u0629", input: batchUnit })),
        field({
          label: "\u0643\u062B\u0627\u0641\u0629 \u0627\u0644\u0645\u0646\u062A\u062C (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)",
          input: densityInput,
          hint: "\u0644\u0648 \u0627\u0644\u062F\u0641\u0639\u0629 \u0628\u0627\u0644\u0644\u062A\u0631 \u0648\u0627\u0644\u0645\u0643\u0648\u0646\u0627\u062A \u0628\u0627\u0644\u0648\u0632\u0646\u060C \u0627\u0644\u0643\u062B\u0627\u0641\u0629 \u0645\u0637\u0644\u0648\u0628\u0629"
        }),
        h(
          "div",
          { class: "field-row" },
          field({ label: "\u0648\u0632\u0646 \u0627\u0644\u0642\u0637\u0639\u0629", input: pieceWeight }),
          field({ label: "\u0648\u062D\u062F\u0629 \u0627\u0644\u0642\u0637\u0639\u0629", input: pieceUnit })
        ),
        field({ label: "\u0646\u0633\u0628\u0629 \u0627\u0644\u0641\u0627\u0642\u062F %", input: lossPct })
      ),
      problem,
      scaledBox,
      costCard
    );
    const deleteButton = h("button", { class: "btn btn-danger btn-block", type: "button" }, "\u062D\u0630\u0641 \u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629");
    deleteButton.addEventListener("click", async () => {
      const confirmed = await confirmSheet({
        title: "\u062D\u0630\u0641 \u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629",
        message: `\u0647\u062A\u062A\u0634\u0627\u0644 ${formula.name_ar} \u0645\u0646 \u0627\u0644\u0642\u0627\u0626\u0645\u0629. \u0627\u0644\u0623\u0635\u0646\u0627\u0641 \u0646\u0641\u0633\u0647\u0627 \u0645\u0634 \u0647\u062A\u062A\u0623\u062B\u0631.`,
        confirmLabel: "\u0627\u062D\u0630\u0641",
        danger: true
      });
      if (!confirmed) return;
      ctx.store.softDeleteFormula(formula.id);
      await ctx.store.persist();
      window.location.hash = "#/formulas";
      ctx.refresh();
      toast("\u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629 \u0627\u062A\u062D\u0630\u0641\u062A");
    });
    wrapper.append(deleteButton);
    recompute();
    return wrapper;
  }
  function nextFormulaCode(store2) {
    return `FRM-${String(store2.listFormulas().length + 1).padStart(3, "0")}`;
  }

  // ../../packages/services/src/manufacturing/lifecycle.ts
  var HUNDRED2 = parseDecimal("100", QTY_SCALE);
  var ManufacturingOrder = class _ManufacturingOrder {
    constructor(input, stock, now) {
      __publicField(this, "moId");
      __publicField(this, "productItemId");
      __publicField(this, "formulaVersionId");
      __publicField(this, "plannedQty");
      __publicField(this, "overProductionPct");
      __publicField(this, "stock");
      __publicField(this, "now");
      __publicField(this, "statusValue");
      __publicField(this, "produced");
      __publicField(this, "rejects");
      __publicField(this, "materialsStore");
      __publicField(this, "historyStore");
      __publicField(this, "wasteStore");
      __publicField(this, "runsStore");
      __publicField(this, "operatingCosts");
      __publicField(this, "qcHoldValue");
      __publicField(this, "closedAt");
      this.moId = input.moId;
      this.productItemId = input.productItemId;
      this.formulaVersionId = input.formulaVersionId ?? null;
      this.plannedQty = parseDecimal(input.plannedQty, QTY_SCALE, "plannedQty");
      this.overProductionPct = parseDecimal(input.overProductionPct ?? "0", QTY_SCALE, "overProductionPct");
      this.stock = stock;
      this.now = now;
      this.statusValue = "draft";
      this.produced = BigInt(0);
      this.rejects = BigInt(0);
      this.materialsStore = [];
      this.historyStore = [];
      this.wasteStore = [];
      this.runsStore = [];
      this.operatingCosts = BigInt(0);
      this.qcHoldValue = false;
      this.closedAt = null;
      if (this.plannedQty <= BigInt(0)) {
        fail("BATCH_SIZE_INVALID", "\u0643\u0645\u064A\u0629 \u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0645\u062E\u0637\u0637\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631", { moId: input.moId });
      }
      for (const material of input.materials) {
        const planned = parseDecimal(material.plannedQty, QTY_SCALE, `${material.itemId}.plannedQty`);
        if (planned < BigInt(0)) {
          fail("COST_INPUT_INVALID", "\u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u0643\u0648\u0651\u0646 \u0627\u0644\u0645\u062E\u0637\u0637\u0629 \u0645\u0627 \u062A\u0643\u0648\u0646\u0634 \u0633\u0627\u0644\u0628\u0629", { itemId: material.itemId });
        }
        this.materialsStore.push({
          itemId: material.itemId,
          planned,
          unitCost: parseDecimal(material.unitCost ?? "0", COST_OUTPUT_SCALE, "unitCost"),
          reserved: BigInt(0),
          issued: BigInt(0)
        });
      }
      this.record("draft", null);
    }
    static create(input, stock, now = () => (/* @__PURE__ */ new Date()).toISOString()) {
      return new _ManufacturingOrder(input, stock, now);
    }
    record(status, reason) {
      this.historyStore.push({ status, at: this.now(), reason });
    }
    requireStatus(allowed, action) {
      if (this.statusValue === "closed") {
        fail("INVALID_TRANSITION", "\u0627\u0644\u0623\u0645\u0631 \u0645\u0642\u0641\u0648\u0644\u060C \u0645\u0645\u0646\u0648\u0639 \u0623\u064A \u062A\u0639\u062F\u064A\u0644 \u0628\u0639\u062F \u0627\u0644\u0625\u063A\u0644\u0627\u0642", { moId: this.moId });
      }
      if (!allowed.includes(this.statusValue)) {
        fail("INVALID_TRANSITION", `${action} \u0645\u0634 \u0645\u0633\u0645\u0648\u062D \u0648\u0627\u0644\u0623\u0645\u0631 ${this.statusValue}`, {
          moId: this.moId,
          status: this.statusValue,
          allowed
        });
      }
    }
    material(itemId) {
      const found = this.materialsStore.find((material) => material.itemId === itemId);
      if (!found) {
        fail("COST_INPUT_INVALID", `\u0627\u0644\u0635\u0646\u0641 ${itemId} \u0645\u0634 \u0639\u0644\u0649 \u0627\u0644\u0623\u0645\u0631`, { itemId });
      }
      return found;
    }
    get status() {
      return this.statusValue;
    }
    /** Requirements are computed, never typed: this is the plan before approval. */
    plan() {
      this.requireStatus(["draft"], "plan");
      this.statusValue = "planned";
      this.record("planned", "\u0627\u062D\u062A\u064A\u0627\u062C\u0627\u062A \u0627\u0644\u062E\u0627\u0645\u0627\u062A \u0627\u062A\u062D\u0633\u0628\u062A");
    }
    shortages() {
      return this.materialsStore.map((material) => {
        const available = parseDecimal(this.stock.availableQty(material.itemId), QTY_SCALE);
        const shortage = material.planned > available ? material.planned - available : BigInt(0);
        return {
          itemId: material.itemId,
          required: formatDecimal(material.planned, QTY_SCALE),
          available: formatDecimal(available, QTY_SCALE),
          shortage: formatDecimal(shortage, QTY_SCALE)
        };
      }).filter((row2) => Number(row2.shortage) > 0);
    }
    /** Approval reserves; it never deducts. */
    approve() {
      this.requireStatus(["planned", "draft"], "approve");
      const reserved = [];
      try {
        for (const material of this.materialsStore) {
          if (material.planned === BigInt(0)) continue;
          const available = parseDecimal(this.stock.availableQty(material.itemId), QTY_SCALE);
          if (available < material.planned) {
            fail("INSUFFICIENT_STOCK", `\u0627\u0644\u0631\u0635\u064A\u062F \u0627\u0644\u0645\u062A\u0627\u062D \u0645\u0646 ${material.itemId} \u0645\u0634 \u0643\u0627\u0641\u064A \u0644\u0644\u062D\u062C\u0632`, {
              moId: this.moId,
              itemId: material.itemId,
              required: formatDecimal(material.planned, QTY_SCALE),
              available: formatDecimal(available, QTY_SCALE)
            });
          }
          this.stock.reserve({
            docId: this.moId,
            itemId: material.itemId,
            qty: formatDecimal(material.planned, QTY_SCALE)
          });
          material.reserved += material.planned;
          reserved.push(material);
        }
      } catch (error) {
        for (const material of reserved) {
          this.stock.releaseReservation({
            docId: this.moId,
            itemId: material.itemId,
            qty: formatDecimal(material.reserved, QTY_SCALE)
          });
          material.reserved = BigInt(0);
        }
        throw error;
      }
      this.statusValue = "approved";
      this.record("approved", "\u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F \u062D\u062C\u0632 \u0627\u0644\u062E\u0627\u0645\u0627\u062A \u0645\u0646 \u063A\u064A\u0631 \u062E\u0635\u0645");
    }
    start() {
      this.requireStatus(["approved"], "start");
      this.statusValue = "in_progress";
      this.record("in_progress", null);
    }
    /** The deduction happens here, at the quantity actually issued. */
    issueMaterial(itemId, qty2, userId) {
      this.requireStatus(["in_progress"], "issue material");
      const material = this.material(itemId);
      const amount = parseDecimal(qty2, QTY_SCALE, `${itemId}.qty`);
      if (amount <= BigInt(0)) {
        fail("COST_INPUT_INVALID", "\u0643\u0645\u064A\u0629 \u0627\u0644\u0635\u0631\u0641 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631", { itemId });
      }
      const available = parseDecimal(this.stock.availableQty(itemId), QTY_SCALE);
      const outstanding = material.reserved - material.issued;
      if (amount > available + outstanding) {
        fail("OVER_ISSUE", `\u0627\u0644\u0635\u0631\u0641 \u0645\u0646 ${itemId} \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u0645\u062A\u0627\u062D`, {
          moId: this.moId,
          itemId,
          available: formatDecimal(available, QTY_SCALE),
          outstanding: formatDecimal(outstanding, QTY_SCALE)
        });
      }
      this.stock.issue({ docId: this.moId, itemId, qty: formatDecimal(amount, QTY_SCALE) });
      material.issued += amount;
      if (material.issued > material.planned) {
        const excess = material.issued - material.planned;
        this.wasteStore.push({
          kind: "issue",
          itemId,
          qty: formatDecimal(excess, QTY_SCALE),
          reason: "\u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u0646\u0638\u0631\u064A",
          userId,
          at: this.now()
        });
      }
    }
    /** A partial run: its own receipt and its own batch number. */
    produceRun(qty2, rejects, userId) {
      this.requireStatus(["in_progress"], "produce");
      const amount = parseDecimal(qty2, QTY_SCALE, "qty");
      const scrapped = parseDecimal(rejects, QTY_SCALE, "rejects");
      if (amount <= BigInt(0)) {
        fail("COST_INPUT_INVALID", "\u0643\u0645\u064A\u0629 \u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631", { qty: qty2 });
      }
      if (scrapped < BigInt(0) || scrapped > amount) {
        fail("COST_INPUT_INVALID", "\u0627\u0644\u0647\u0627\u0644\u0643 \u0645\u0627 \u064A\u0643\u0648\u0646\u0634 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u0646\u062A\u062C\u0629", { qty: qty2, rejects });
      }
      const ceiling = this.plannedQty + divRound(this.plannedQty * this.overProductionPct, HUNDRED2);
      if (this.produced + amount > ceiling) {
        fail("OVER_PRODUCTION", "\u0627\u0644\u0625\u0646\u062A\u0627\u062C \u062A\u0639\u062F\u0649 \u0646\u0633\u0628\u0629 \u0627\u0644\u0632\u064A\u0627\u062F\u0629 \u0627\u0644\u0645\u0633\u0645\u0648\u062D\u0629", {
          moId: this.moId,
          planned: formatDecimal(this.plannedQty, QTY_SCALE),
          produced: formatDecimal(this.produced + amount, QTY_SCALE),
          ceiling: formatDecimal(ceiling, QTY_SCALE)
        });
      }
      const run = {
        runNo: this.runsStore.length + 1,
        producedQty: formatDecimal(amount, QTY_SCALE),
        rejectsQty: formatDecimal(scrapped, QTY_SCALE),
        batchId: `${this.moId}-B${this.runsStore.length + 1}`
      };
      this.runsStore.push(run);
      this.produced += amount;
      this.rejects += scrapped;
      if (scrapped > BigInt(0)) {
        this.wasteStore.push({
          kind: "production",
          itemId: this.productItemId,
          qty: formatDecimal(scrapped, QTY_SCALE),
          reason: "\u0646\u0627\u062A\u062C \u0623\u0642\u0644 \u0645\u0646 \u0627\u0644\u0645\u062E\u0637\u0637",
          userId,
          at: this.now()
        });
      }
      return run;
    }
    recordOperatingCost(amount) {
      if (this.statusValue === "closed" || this.statusValue === "cancelled") {
        fail("INVALID_TRANSITION", "\u0627\u0644\u0623\u0645\u0631 \u0645\u0642\u0641\u0648\u0644 \u0623\u0648 \u0645\u0644\u063A\u064A", { moId: this.moId, status: this.statusValue });
      }
      const value = parseDecimal(amount, COST_OUTPUT_SCALE, "amount");
      if (value < BigInt(0)) fail("COST_INPUT_INVALID", "\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u062A\u0634\u063A\u064A\u0644 \u0645\u0627 \u062A\u0643\u0648\u0646\u0634 \u0633\u0627\u0644\u0628\u0629");
      this.operatingCosts += value;
    }
    recordWaste(kind, itemId, qty2, reason, userId) {
      this.requireStatus(["in_progress", "qc_review"], "record waste");
      if (reason.trim() === "") {
        fail("COST_INPUT_INVALID", "\u0627\u0644\u0641\u0627\u0642\u062F \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0644\u064A\u0647 \u0633\u0628\u0628 \u0645\u0643\u062A\u0648\u0628");
      }
      this.wasteStore.push({
        kind,
        itemId,
        qty: formatDecimal(parseDecimal(qty2, QTY_SCALE, "qty"), QTY_SCALE),
        reason,
        userId,
        at: this.now()
      });
    }
    submitForQc() {
      this.requireStatus(["in_progress"], "submit for QC");
      this.statusValue = "qc_review";
      this.record("qc_review", null);
    }
    /** The final product gate: only here does the finished goods enter the warehouse. */
    approveQc(userId) {
      this.requireStatus(["qc_review"], "approve QC");
      if (this.qcHoldValue) {
        fail("QC_HOLD", "\u0627\u0644\u062A\u0634\u063A\u064A\u0644\u0629 \u0645\u062D\u062C\u0648\u0632\u0629\u060C \u0645\u064A\u0646\u0641\u0639\u0634 \u062A\u0639\u062A\u0645\u062F \u0642\u0628\u0644 \u0641\u0643 \u0627\u0644\u062D\u062C\u0632", { moId: this.moId });
      }
      if (this.runsStore.length === 0) {
        fail("INVALID_TRANSITION", "\u0645\u0641\u064A\u0634 \u0625\u0646\u062A\u0627\u062C \u064A\u062A\u0639\u062A\u0645\u062F", { moId: this.moId });
      }
      for (const run of this.runsStore) {
        const good = parseDecimal(run.producedQty, QTY_SCALE) - parseDecimal(run.rejectsQty, QTY_SCALE);
        if (good > BigInt(0)) {
          this.stock.produce({
            docId: `${this.moId}:${run.batchId}`,
            itemId: this.productItemId,
            qty: formatDecimal(good, QTY_SCALE)
          });
        }
      }
      for (const material of this.materialsStore) {
        const leftover = material.reserved - material.issued;
        if (leftover > BigInt(0)) {
          this.stock.releaseReservation({
            docId: this.moId,
            itemId: material.itemId,
            qty: formatDecimal(leftover, QTY_SCALE)
          });
          material.reserved -= leftover;
        }
      }
      this.statusValue = "completed";
      this.record("completed", `\u0627\u0639\u062A\u0645\u0627\u062F \u0627\u0644\u062C\u0648\u062F\u0629 \u0628\u0648\u0627\u0633\u0637\u0629 ${userId}`);
    }
    rejectQc(reason, userId) {
      this.requireStatus(["qc_review"], "reject QC");
      this.qcHoldValue = true;
      this.record("qc_review", `\u0645\u0631\u0641\u0648\u0636: ${reason} (${userId})`);
      for (const run of this.runsStore) {
        this.wasteStore.push({
          kind: "qc_return",
          itemId: this.productItemId,
          qty: run.rejectsQty,
          reason,
          userId,
          at: this.now()
        });
      }
    }
    releaseQcHold() {
      if (!this.qcHoldValue) return;
      this.qcHoldValue = false;
      this.record(this.statusValue, "\u0641\u0643 \u062D\u062C\u0632 \u0627\u0644\u062C\u0648\u062F\u0629");
    }
    /** A closed order is final. A large variance has to be reviewed before closing. */
    close(input = { userId: "system" }) {
      this.requireStatus(["completed"], "close");
      const variance = this.variancePctValue();
      const threshold = input.approvedVariancePct ?? null;
      if (variance !== null && threshold !== null) {
        const absolute = Number(variance) < 0 ? -Number(variance) : Number(variance);
        if (absolute > Number(threshold)) {
          fail("INVALID_TRANSITION", "\u0641\u0631\u0642 \u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0643\u0628\u064A\u0631\u060C \u0627\u0644\u0623\u0645\u0631 \u0645\u062D\u062A\u0627\u062C \u0645\u0631\u0627\u062C\u0639\u0629 \u0642\u0628\u0644 \u0627\u0644\u0625\u063A\u0644\u0627\u0642", {
            variancePct: variance,
            threshold
          });
        }
      }
      this.statusValue = "closed";
      this.closedAt = this.now();
      this.record("closed", input.userId);
    }
    cancel(reason, userId) {
      if (this.statusValue === "closed" || this.statusValue === "completed") {
        fail("INVALID_TRANSITION", "\u0627\u0644\u0623\u0645\u0631 \u0645\u0643\u062A\u0645\u0644 \u0623\u0648 \u0645\u0642\u0641\u0648\u0644\u060C \u0645\u064A\u0646\u0641\u0639\u0634 \u064A\u062A\u0644\u063A\u064A", {
          moId: this.moId,
          status: this.statusValue
        });
      }
      if (reason.trim() === "") {
        fail("COST_INPUT_INVALID", "\u0627\u0644\u0625\u0644\u063A\u0627\u0621 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0644\u064A\u0647 \u0633\u0628\u0628 \u0645\u0643\u062A\u0648\u0628");
      }
      if (this.statusValue === "in_progress" && this.produced === BigInt(0)) {
        fail("INVALID_TRANSITION", "\u0645\u0641\u064A\u0634 \u062C\u0632\u0621 \u0645\u0643\u062A\u0645\u0644 \u064A\u062A\u0644\u063A\u064A \u0639\u0644\u064A\u0647", { moId: this.moId });
      }
      for (const material of this.materialsStore) {
        const leftover = material.reserved - material.issued;
        if (leftover > BigInt(0)) {
          this.stock.releaseReservation({
            docId: this.moId,
            itemId: material.itemId,
            qty: formatDecimal(leftover, QTY_SCALE)
          });
          material.reserved -= leftover;
        }
      }
      this.statusValue = "cancelled";
      this.record("cancelled", `${reason} (${userId})`);
    }
    actualCostValue() {
      const materialCosts = this.materialsStore.map(
        (material) => moneyTimesQty(material.unitCost, material.issued)
      );
      return sumMinor(materialCosts) + this.operatingCosts;
    }
    plannedCostValue() {
      const materialCosts = this.materialsStore.map(
        (material) => moneyTimesQty(material.unitCost, material.planned)
      );
      return sumMinor(materialCosts);
    }
    variancePctValue() {
      const planned = this.plannedCostValue();
      if (planned === BigInt(0)) return null;
      const actual = this.actualCostValue();
      return formatDecimal(divRound((actual - planned) * HUNDRED2, planned), QTY_SCALE);
    }
    snapshot() {
      return {
        moId: this.moId,
        productItemId: this.productItemId,
        formulaVersionId: this.formulaVersionId,
        status: this.statusValue,
        qcHold: this.qcHoldValue,
        plannedQty: formatDecimal(this.plannedQty, QTY_SCALE),
        producedQty: formatDecimal(this.produced, QTY_SCALE),
        rejectsQty: formatDecimal(this.rejects, QTY_SCALE),
        goodQty: formatDecimal(this.produced - this.rejects, QTY_SCALE),
        remainingQty: formatDecimal(
          this.plannedQty - this.produced > BigInt(0) ? this.plannedQty - this.produced : BigInt(0),
          QTY_SCALE
        ),
        materials: this.materialsStore.map((material) => ({
          itemId: material.itemId,
          plannedQty: formatDecimal(material.planned, QTY_SCALE),
          reservedQty: formatDecimal(material.reserved, QTY_SCALE),
          issuedQty: formatDecimal(material.issued, QTY_SCALE),
          varianceQty: formatDecimal(material.issued - material.planned, QTY_SCALE),
          availableQty: this.stock.availableQty(material.itemId)
        })),
        runs: this.runsStore.map((run) => ({ ...run })),
        waste: this.wasteStore.map((entry) => ({ ...entry })),
        history: this.historyStore.map((entry) => ({ ...entry })),
        actualCost: formatDecimal(this.actualCostValue(), COST_OUTPUT_SCALE),
        plannedCost: formatDecimal(this.plannedCostValue(), COST_OUTPUT_SCALE),
        variancePct: this.variancePctValue(),
        closedAt: this.closedAt
      };
    }
  };

  // src/dates.ts
  function formatDate(value) {
    if (!value) return "";
    const [year, month, day] = value.slice(0, 10).split("-");
    if (!year || !month || !day) return value;
    return `${day}/${month}/${year}`;
  }
  function formatMonth(value) {
    if (!value) return "";
    const [year, month] = value.slice(0, 7).split("-");
    if (!year || !month) return value;
    return `${month}/${year}`;
  }
  function formatDateTime(value) {
    if (!value) return "";
    const text = value.replace("T", " ");
    const time = text.slice(11, 16);
    return time ? `${formatDate(text)} ${time}` : formatDate(text);
  }
  function parseDate(text) {
    const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec((text ?? "").trim());
    if (!match) return null;
    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);
    const probe = new Date(Date.UTC(year, month - 1, day));
    if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) return null;
    return `${match[3]}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  // src/manufacturing.ts
  var MO_STATUS_LABEL = {
    draft: "\u0645\u0633\u0648\u062F\u0629",
    planned: "\u0645\u062E\u0637\u0637",
    approved: "\u0645\u0639\u062A\u0645\u062F \u0648\u0645\u062D\u062C\u0648\u0632",
    in_progress: "\u062A\u062D\u062A \u0627\u0644\u062A\u0635\u0646\u064A\u0639",
    qc_review: "\u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u062C\u0648\u062F\u0629",
    completed: "\u0645\u0643\u062A\u0645\u0644",
    closed: "\u0645\u0642\u0641\u0648\u0644",
    cancelled: "\u0645\u0644\u063A\u064A"
  };
  var WASTE_LABEL = {
    issue: "\u0632\u064A\u0627\u062F\u0629 \u0635\u0631\u0641",
    production: "\u0641\u0627\u0642\u062F \u0625\u0646\u062A\u0627\u062C",
    qc_return: "\u0645\u0631\u062A\u062C\u0639 \u062C\u0648\u062F\u0629",
    rework: "\u0625\u0639\u0627\u062F\u0629 \u062A\u0634\u063A\u064A\u0644"
  };
  var AppPort = class {
    constructor(store2, moId, docNo) {
      this.store = store2;
      this.moId = moId;
      this.docNo = docNo;
      this.live = false;
      this.productUnitCost = "0.0000";
      this.prices = /* @__PURE__ */ new Map();
    }
    setPrices(materials) {
      for (const material of materials) this.prices.set(material.itemId, material.unitCost);
    }
    availableQty(itemId) {
      if (!this.live) return "999999999.000000";
      return this.store.availableFor(itemId, this.moId);
    }
    reserve(input) {
      if (!this.live) return;
      this.store.reserveStock({ docId: input.docId, itemId: input.itemId, qty: input.qty });
    }
    releaseReservation(input) {
      if (!this.live) return;
      this.store.releaseStock({ docId: input.docId, itemId: input.itemId });
    }
    reservedQty(input) {
      if (!this.live) return "0.000000";
      return this.store.reservedTotal(input.itemId, this.moId);
    }
    issue(input) {
      if (!this.live) return;
      this.store.moIssue({
        docId: this.docNo,
        itemId: input.itemId,
        qty: input.qty,
        unitCost: this.prices.get(input.itemId) ?? "0.0000",
        opId: `mo-issue:${this.moId}:${input.itemId}:${Date.now()}`
      });
    }
    produce(input) {
      if (!this.live) return;
      this.store.moProduce({
        docId: this.docNo,
        itemId: input.itemId,
        qty: input.qty,
        unitCost: this.productUnitCost,
        opId: `mo-produce:${this.moId}:${input.docId}`
      });
    }
  };
  function applyEvent(engine, event) {
    switch (event.type) {
      case "plan":
        engine.plan();
        return;
      case "approve":
        engine.approve();
        return;
      case "start":
        engine.start();
        return;
      case "issue":
        engine.issueMaterial(String(event.itemId), String(event.qty), "app");
        return;
      case "produce":
        engine.produceRun(String(event.qty), String(event.rejects), "app");
        return;
      case "opcost":
        engine.recordOperatingCost(String(event.amount));
        return;
      case "waste":
        engine.recordWaste(event.kind, String(event.itemId), String(event.qty), String(event.reason), "app");
        return;
      case "qc_submit":
        engine.submitForQc();
        return;
      case "qc_approve":
        engine.approveQc("app");
        return;
      case "qc_reject":
        engine.rejectQc(String(event.reason), "app");
        return;
      case "qc_release":
        engine.releaseQcHold();
        return;
      case "close":
        engine.close({ userId: "app" });
        return;
      case "cancel":
        engine.cancel(String(event.reason), "app");
        return;
      default:
        return;
    }
  }
  function hydrate(store2, row2) {
    const materials = JSON.parse(row2.materials_json);
    const events = JSON.parse(row2.events_json);
    const port = new AppPort(store2, row2.id, row2.doc_no);
    port.setPrices(materials);
    const engine = ManufacturingOrder.create(
      {
        moId: row2.id,
        productItemId: row2.product_item_id,
        formulaVersionId: row2.formula_version_id,
        plannedQty: row2.planned_qty,
        materials
      },
      port,
      () => (/* @__PURE__ */ new Date()).toISOString()
    );
    for (const event of events) applyEvent(engine, event);
    port.live = true;
    return { engine, port, events };
  }
  function persist(store2, moId, engine, events) {
    const snap = engine.snapshot();
    store2.saveMo(moId, {
      status: snap.status,
      qcHold: snap.qcHold,
      plannedCost: snap.plannedCost,
      actualCost: snap.actualCost,
      variancePct: snap.variancePct,
      events,
      closedAt: snap.closedAt
    });
  }
  function versionOf(store2, formulaId) {
    const data = store2.getFormula(formulaId);
    if (!data) return null;
    const materials = store2.listMaterials();
    const prices = materials.map((material) => ({
      itemId: material.id,
      price: material.last_purchase_price,
      per: material.base_unit_id
    }));
    const version = {
      formulaId: data.formula.id,
      versionNo: data.version.version_no,
      status: "draft",
      baseQty: data.version.batch_size_qty,
      baseUnit: data.version.batch_size_unit_id,
      yieldPct: data.version.yield_pct,
      productDensityGPerMl: null,
      components: data.lines.map((line2) => ({
        itemId: line2.item_id,
        pct: line2.pct_by_weight,
        unit: line2.unit_id,
        densityGPerMl: materials.find((material) => material.id === line2.item_id)?.density_g_per_ml ?? null
      }))
    };
    return { version, prices, versionId: data.version.id };
  }
  function renderProduction(ctx) {
    const orders = ctx.store.moList();
    const wrapper = h("section", {});
    wrapper.append(
      h(
        "div",
        { class: "section-head" },
        h("h2", {}, "\u0623\u0648\u0627\u0645\u0631 \u0627\u0644\u062A\u0635\u0646\u064A\u0639"),
        h("span", { class: "count-pill" }, `${orders.length} \u0623\u0645\u0631`)
      )
    );
    if (orders.length === 0) {
      wrapper.append(
        emptyState({
          title: "\u0645\u0641\u064A\u0634 \u0623\u0648\u0627\u0645\u0631 \u062A\u0635\u0646\u064A\u0639",
          message: "\u0623\u0645\u0631 \u0627\u0644\u062A\u0635\u0646\u064A\u0639 \u0628\u064A\u0627\u062E\u062F \u062A\u0631\u0643\u064A\u0628\u0629 \u0648\u0643\u0645\u064A\u0629\u060C \u0648\u064A\u062D\u0633\u0628 \u0627\u062D\u062A\u064A\u0627\u062C\u0627\u062A \u0627\u0644\u062E\u0627\u0645\u0627\u062A \u0645\u0646 \u0627\u0644\u0645\u062E\u0632\u0646.",
          actionLabel: "\u0623\u0645\u0631 \u062A\u0635\u0646\u064A\u0639 \u062C\u062F\u064A\u062F",
          onAction: () => openMoSheet(ctx)
        })
      );
      return wrapper;
    }
    const list = h("ul", { class: "list" });
    for (const order of orders) {
      const button = h(
        "button",
        { class: "row", type: "button" },
        h("span", { class: "row-avatar" }, "\u062A"),
        h(
          "span",
          { class: "row-body" },
          h("span", { class: "row-title" }, `${order.doc_no} \xB7 ${order.name_ar}`),
          h(
            "span",
            { class: "row-meta" },
            h("span", { class: "chip chip-muted" }, `${qty(order.planned_qty)} ${unitLabel(order.unit_id)}`),
            h("span", { class: "chip" }, MO_STATUS_LABEL[order.status] ?? order.status),
            order.qc_hold ? h("span", { class: "chip" }, "\u0645\u062D\u062C\u0648\u0632 \u062C\u0648\u062F\u0629") : null
          )
        ),
        h("span", { class: "row-end" }, money(order.actual_cost), h("small", {}, "\u062A\u0643\u0644\u0641\u0629 \u0641\u0639\u0644\u064A\u0629"))
      );
      button.addEventListener("click", () => ctx.openMo(order.id));
      list.append(h("li", {}, button));
    }
    wrapper.append(list);
    return wrapper;
  }
  function openMoSheet(ctx) {
    const formulas = ctx.store.listFormulas();
    if (formulas.length === 0) {
      openSheet({
        title: "\u0623\u0645\u0631 \u062A\u0635\u0646\u064A\u0639",
        body: h("p", { class: "muted" }, "\u0645\u062D\u062A\u0627\u062C \u062A\u0631\u0643\u064A\u0628\u0629 \u0627\u0644\u0623\u0648\u0644 \u0639\u0634\u0627\u0646 \u062A\u0639\u0645\u0644 \u0623\u0645\u0631 \u062A\u0635\u0646\u064A\u0639.")
      });
      return;
    }
    const formulaSelect = select({
      value: formulas[0].id,
      items: formulas.map((formula) => ({ value: formula.id, label: `${formula.code} \xB7 ${formula.name_ar}` }))
    });
    const qtyInput = textInput({ placeholder: "1000", inputmode: "decimal" });
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    const save = h("button", { class: "btn btn-block", type: "button" }, "\u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0623\u0645\u0631");
    const form = h(
      "form",
      {},
      field({ label: "\u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629", input: formulaSelect }),
      field({ label: "\u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u062E\u0637\u0637\u0629", input: qtyInput, hint: "\u0628\u0646\u0641\u0633 \u0648\u062D\u062F\u0629 \u062F\u0641\u0639\u0629 \u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629" }),
      h("p", { class: "muted" }, "\u0627\u0644\u0627\u062D\u062A\u064A\u0627\u062C\u0627\u062A \u0628\u062A\u062A\u062D\u0633\u0628 \u0645\u0646 \u0645\u062D\u0631\u0643 \u0627\u0644\u062A\u062D\u062C\u064A\u0645\u060C \u0648\u0627\u0644\u0646\u0648\u0627\u0642\u0635 \u0628\u062A\u062A\u0642\u0627\u0631\u0646 \u0628\u0627\u0644\u0645\u062E\u0632\u0646."),
      errorLine
    );
    save.addEventListener("click", async () => {
      errorLine.hidden = true;
      const fail2 = (message) => {
        errorLine.textContent = message;
        errorLine.hidden = false;
      };
      const planned = (qtyInput.value || "").trim();
      if (!/^\d+(\.\d+)?$/.test(planned) || Number(planned) <= 0) return fail2("\u0627\u0644\u0643\u0645\u064A\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631");
      const built = versionOf(ctx.store, formulaSelect.value);
      if (!built) return fail2("\u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629 \u0645\u0634 \u0645\u0648\u062C\u0648\u062F\u0629");
      let scaled;
      try {
        scaled = scaleFormula(built.version, planned, built.version.baseUnit);
      } catch (error) {
        return fail2(errorText(error));
      }
      const productId = ctx.store.ensureProductForFormula(formulaSelect.value);
      if (!productId) return fail2("\u0645\u0641\u064A\u0634 \u0645\u0646\u062A\u062C \u0646\u0647\u0627\u0626\u064A \u0644\u0644\u062A\u0631\u0643\u064A\u0628\u0629 \u062F\u064A");
      const materials = scaled.components.map((component) => ({
        itemId: component.itemId,
        plannedQty: component.qty,
        unitCost: built.prices.find((price) => price.itemId === component.itemId)?.price ?? "0.0000"
      }));
      const id = ctx.store.createMo({
        opId: `mo:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`,
        productItemId: productId,
        formulaVersionId: built.versionId,
        plannedQty: planned,
        unitId: built.version.baseUnit,
        materials
      });
      await ctx.store.persist();
      sheet.close();
      ctx.openMo(id);
    });
    const sheet = openSheet({ title: "\u0623\u0645\u0631 \u062A\u0635\u0646\u064A\u0639 \u062C\u062F\u064A\u062F", body: form, footer: h("div", {}, save) });
  }
  function row(label, value) {
    return h("div", {}, h("dt", {}, label), h("dd", {}, value));
  }
  function renderMo(ctx, moId) {
    const stored = ctx.store.moRow(moId);
    if (!stored) {
      window.location.hash = "#/production";
      return h("div", {});
    }
    const { engine } = hydrate(ctx.store, stored);
    const snap = engine.snapshot();
    const product = ctx.store.findMaterial(snap.productItemId);
    const wrapper = h("section", {});
    const act = async (event, work, message) => {
      const fresh = ctx.store.moRow(moId);
      const live = hydrate(ctx.store, fresh);
      try {
        work(live.engine, live.port);
      } catch (error) {
        let message2 = errorText(error);
        for (const material of ctx.store.listMaterials()) {
          if (message2.includes(material.id)) message2 = message2.split(material.id).join(material.name_ar);
        }
        toast(message2, true);
        return;
      }
      live.events.push(event);
      persist(ctx.store, moId, live.engine, live.events);
      await ctx.store.persist();
      ctx.refresh();
      toast(message);
    };
    wrapper.append(
      h(
        "div",
        { class: "card" },
        h("h3", {}, stored.doc_no),
        h(
          "div",
          { class: "kv" },
          row("\u0627\u0644\u0645\u0646\u062A\u062C", product?.name_ar ?? snap.productItemId),
          row("\u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u062E\u0637\u0637\u0629", `${qty(snap.plannedQty)} ${unitLabel(stored.unit_id)}`),
          row("\u0627\u0644\u062D\u0627\u0644\u0629", MO_STATUS_LABEL[snap.status] ?? snap.status),
          snap.qcHold ? row("\u062D\u062C\u0632 \u0627\u0644\u062C\u0648\u062F\u0629", "\u0627\u0644\u062A\u0634\u063A\u064A\u0644\u0629 \u0645\u062D\u062C\u0648\u0632\u0629\u060C \u0645\u064A\u0646\u0641\u0639\u0634 \u062A\u062A\u0642\u0641\u0644") : null,
          row("\u0627\u0644\u0645\u0646\u062A\u062C \u0627\u0644\u0635\u0627\u0644\u062D", `${qty(snap.goodQty)} ${unitLabel(stored.unit_id)}`)
        )
      )
    );
    const materialsCard = h("div", { class: "card" }, h("h3", {}, "\u0627\u062D\u062A\u064A\u0627\u062C\u0627\u062A \u0627\u0644\u062E\u0627\u0645\u0627\u062A"));
    const kv = h("div", { class: "kv" });
    for (const material of snap.materials) {
      const item = ctx.store.findMaterial(material.itemId);
      kv.append(
        h(
          "div",
          {},
          h("dt", {}, item?.name_ar ?? material.itemId),
          h(
            "dd",
            {},
            `\u0645\u0637\u0644\u0648\u0628 ${qty(material.plannedQty)} \xB7 \u0645\u062D\u062C\u0648\u0632 ${qty(material.reservedQty)} \xB7 \u0645\u0635\u0631\u0648\u0641 ${qty(material.issuedQty)} \xB7 \u0645\u062A\u0627\u062D ${qty(material.availableQty)}`
          )
        )
      );
    }
    materialsCard.append(kv);
    const shortages = snap.status === "draft" || snap.status === "planned" ? engine.shortages() : [];
    if (shortages.length > 0) {
      const warn = h("div", { class: "warn", style: "margin-top:10px" }, h("strong", {}, "\u0646\u0648\u0627\u0642\u0635 \u0641\u064A \u0627\u0644\u0645\u062E\u0632\u0646"));
      for (const shortage of shortages) {
        const item = ctx.store.findMaterial(shortage.itemId);
        warn.append(h("div", {}, `${item?.name_ar ?? shortage.itemId}: \u0646\u0627\u0642\u0635 ${qty(shortage.shortage)}`));
      }
      materialsCard.append(warn);
    }
    wrapper.append(materialsCard);
    const actions = h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u062E\u0637\u0648\u0627\u062A"));
    const buttons = h("div", { style: "display:grid;gap:8px" });
    const addButton = (label, onClick, kind = "btn") => {
      const button = h("button", { class: `btn btn-block ${kind === "btn" ? "" : kind}`, type: "button" }, label);
      button.addEventListener("click", onClick);
      buttons.append(button);
    };
    if (snap.status === "draft") {
      addButton("\u0627\u062D\u0633\u0628 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u062C\u0627\u062A", () => void act({ type: "plan" }, (order) => order.plan(), "\u0627\u0644\u0627\u062D\u062A\u064A\u0627\u062C\u0627\u062A \u0627\u062A\u062D\u0633\u0628\u062A"));
    }
    if (snap.status === "draft" || snap.status === "planned") {
      addButton(
        "\u0627\u0639\u062A\u0645\u0627\u062F \u0648\u062D\u062C\u0632 \u0627\u0644\u062E\u0627\u0645\u0627\u062A",
        () => void act({ type: "approve" }, (order) => order.approve(), "\u0627\u0644\u0623\u0645\u0631 \u0627\u062A\u0639\u062A\u0645\u062F \u0648\u0627\u0644\u062E\u0627\u0645\u0627\u062A \u0627\u062A\u062D\u062C\u0632\u062A")
      );
      addButton(
        "\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0623\u0645\u0631",
        () => {
          const reason = textInput({ placeholder: "\u0633\u0628\u0628 \u0627\u0644\u0625\u0644\u063A\u0627\u0621" });
          const sheet = openSheet({
            title: "\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0623\u0645\u0631",
            body: h("form", {}, field({ label: "\u0627\u0644\u0633\u0628\u0628", input: reason })),
            footer: h(
              "div",
              {},
              (() => {
                const confirm = h("button", { class: "btn btn-block btn-danger", type: "button" }, "\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0623\u0645\u0631");
                confirm.addEventListener("click", () => {
                  sheet.close();
                  void act({ type: "cancel", reason: reason.value }, (order) => order.cancel(reason.value, "app"), "\u0627\u0644\u0623\u0645\u0631 \u0627\u062A\u0644\u063A\u0649");
                });
                return confirm;
              })()
            )
          });
        },
        "btn-danger"
      );
    }
    if (snap.status === "approved") {
      addButton("\u0627\u0628\u062F\u0623 \u0627\u0644\u062A\u0635\u0646\u064A\u0639", () => void act({ type: "start" }, (order) => order.start(), "\u0627\u0644\u062A\u0635\u0646\u064A\u0639 \u0628\u062F\u0623"));
    }
    if (snap.status === "in_progress") {
      addButton("\u0635\u0631\u0641 \u062E\u0627\u0645\u0629", () => openIssueSheet(ctx, moId, snap, act));
      addButton("\u062A\u0633\u062C\u064A\u0644 \u0625\u0646\u062A\u0627\u062C", () => openProduceSheet(ctx, moId, snap, act));
      addButton("\u062A\u0633\u062C\u064A\u0644 \u0641\u0627\u0642\u062F", () => openWasteSheet(ctx, moId, snap, act), "btn-ghost");
      addButton(
        "\u0625\u0631\u0633\u0627\u0644 \u0644\u0644\u062C\u0648\u062F\u0629",
        () => void act({ type: "qc_submit" }, (order) => order.submitForQc(), "\u0627\u0644\u0623\u0645\u0631 \u0631\u0627\u062D \u0644\u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u062C\u0648\u062F\u0629")
      );
    }
    if (snap.status === "qc_review") {
      addButton("\u0627\u0639\u062A\u0645\u0627\u062F \u0627\u0644\u062C\u0648\u062F\u0629 \u0648\u0627\u0633\u062A\u0644\u0627\u0645 \u0627\u0644\u0645\u0646\u062A\u062C", () => {
        ctx.store.addQc({ moId, batchId: snap.runs[0]?.batchId ?? null, result: "pass", notes: "\u0641\u062D\u0635 \u0646\u0647\u0627\u0626\u064A \u0646\u0627\u062C\u062D" });
        void act(
          { type: "qc_approve" },
          (order, port) => {
            const before = order.snapshot();
            const good = Number(before.goodQty);
            port.productUnitCost = good > 0 ? (Number(before.actualCost) / good).toFixed(4) : "0.0000";
            order.approveQc("app");
          },
          "\u0627\u0644\u062C\u0648\u062F\u0629 \u0627\u062A\u0639\u0645\u062F\u062A \u0648\u0627\u0644\u0645\u0646\u062A\u062C \u062F\u062E\u0644 \u0627\u0644\u0645\u062E\u0632\u0646"
        );
      });
      addButton("\u0631\u0641\u0636 \u0627\u0644\u062C\u0648\u062F\u0629", () => openQcRejectSheet(ctx, moId, snap, act), "btn-danger");
      if (snap.qcHold) addButton("\u0641\u0643 \u062D\u062C\u0632 \u0627\u0644\u062C\u0648\u062F\u0629", () => void act({ type: "qc_release" }, (order) => order.releaseQcHold(), "\u0627\u0644\u062D\u062C\u0632 \u0627\u062A\u0641\u0643"), "btn-ghost");
    }
    if (snap.status === "completed") {
      addButton(
        "\u0625\u063A\u0644\u0627\u0642 \u0627\u0644\u0623\u0645\u0631",
        () => void act({ type: "close" }, (order) => order.close({ userId: "app" }), "\u0627\u0644\u0623\u0645\u0631 \u0627\u062A\u0642\u0641\u0644")
      );
    }
    if (buttons.childElementCount > 0) {
      actions.append(buttons);
      wrapper.append(actions);
    }
    if (snap.runs.length > 0) {
      const card = h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u062A\u0634\u063A\u064A\u0644\u0627\u062A"));
      const runs = h("div", { class: "kv" });
      for (const run of snap.runs) {
        runs.append(
          h(
            "div",
            {},
            h("dt", {}, `\u062A\u0634\u063A\u064A\u0644\u0629 ${run.runNo} \xB7 ${run.batchId}`),
            h("dd", {}, `\u0645\u0646\u062A\u062C ${qty(run.producedQty)} \xB7 \u0647\u0627\u0644\u0643 ${qty(run.rejectsQty)}`)
          )
        );
      }
      card.append(runs);
      wrapper.append(card);
    }
    if (snap.waste.length > 0) {
      const card = h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u0641\u0627\u0642\u062F"));
      const waste = h("div", { class: "kv" });
      for (const entry of snap.waste) {
        const item = ctx.store.findMaterial(entry.itemId);
        waste.append(
          h("div", {}, h("dt", {}, `${WASTE_LABEL[entry.kind] ?? entry.kind} \xB7 ${item?.name_ar ?? entry.itemId}`), h("dd", {}, `${qty(entry.qty)} \xB7 ${entry.reason}`))
        );
      }
      card.append(waste);
      wrapper.append(card);
    }
    const qcCard = h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u062C\u0648\u062F\u0629"));
    const inspections = ctx.store.qcFor(moId);
    if (inspections.length === 0) {
      qcCard.append(h("p", { class: "muted" }, snap.status === "qc_review" ? "\u0645\u0633\u062A\u0646\u064A\u0629 \u0646\u062A\u064A\u062C\u0629 \u0627\u0644\u0641\u062D\u0635" : "\u0645\u0641\u064A\u0634 \u0641\u062D\u0635 \u0627\u062A\u0633\u062C\u0644"));
    } else {
      const kvQc = h("div", { class: "kv" });
      for (const inspection of inspections) {
        kvQc.append(
          h(
            "div",
            {},
            h("dt", {}, inspection.result === "pass" ? "\u0646\u0627\u062C\u062D" : "\u0645\u0631\u0641\u0648\u0636"),
            h("dd", {}, `${inspection.notes ?? ""} \xB7 ${formatDateTime(inspection.inspected_at)}`)
          )
        );
      }
      qcCard.append(kvQc);
    }
    wrapper.append(qcCard);
    const costCard = h("div", { class: "card card-cost" }, h("h3", {}, "\u0627\u0644\u062A\u0643\u0644\u0641\u0629: \u0645\u062E\u0637\u0637 \u0645\u0642\u0627\u0628\u0644 \u0641\u0639\u0644\u064A"));
    costCard.append(
      h(
        "div",
        { class: "kv" },
        row("\u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0645\u062E\u0637\u0637\u0629", money(snap.plannedCost)),
        row("\u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0641\u0639\u0644\u064A\u0629", money(snap.actualCost)),
        row("\u0641\u0631\u0642 \u0627\u0644\u062A\u0643\u0644\u0641\u0629", snap.variancePct === null ? "-" : `${snap.variancePct}%`)
      )
    );
    wrapper.append(costCard);
    const historyCard = h("div", { class: "card" }, h("h3", {}, "\u0633\u062C\u0644 \u0627\u0644\u0623\u0645\u0631"));
    const history = h("div", { class: "kv" });
    for (const entry of snap.history) {
      history.append(
        h("div", {}, h("dt", {}, MO_STATUS_LABEL[entry.status] ?? entry.status), h("dd", {}, entry.reason ?? entry.at.slice(0, 16).replace("T", " ")))
      );
    }
    historyCard.append(history);
    wrapper.append(historyCard);
    return wrapper;
  }
  function materialItems(ctx, snap) {
    return snap.materials.map((material) => {
      const item = ctx.store.findMaterial(material.itemId);
      return {
        value: material.itemId,
        label: `${item?.name_ar ?? material.itemId} (\u0645\u062A\u0628\u0642\u064A ${qty(
          (Number(material.plannedQty) - Number(material.issuedQty)).toFixed(3)
        )})`
      };
    });
  }
  function openIssueSheet(ctx, moId, snap, act) {
    const items = materialItems(ctx, snap);
    const itemSelect = select({ value: items[0]?.value, items });
    const qtyInput = textInput({ placeholder: "10", inputmode: "decimal" });
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    const save = h("button", { class: "btn btn-block", type: "button" }, "\u0635\u0631\u0641 \u0627\u0644\u062E\u0627\u0645\u0629");
    const form = h(
      "form",
      {},
      field({ label: "\u0627\u0644\u062E\u0627\u0645\u0629", input: itemSelect }),
      field({ label: "\u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u0635\u0631\u0648\u0641\u0629", input: qtyInput }),
      h("p", { class: "muted" }, "\u0627\u0644\u0635\u0631\u0641 \u0647\u0648 \u0627\u0644\u0644\u064A \u0628\u064A\u062E\u0635\u0645 \u0645\u0646 \u0627\u0644\u0645\u062E\u0632\u0646\u060C \u0627\u0644\u062D\u062C\u0632 \u0645\u0634 \u0628\u064A\u062E\u0635\u0645."),
      errorLine
    );
    save.addEventListener("click", async () => {
      errorLine.hidden = true;
      const amount = (qtyInput.value || "").trim();
      if (!/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) {
        errorLine.textContent = "\u0627\u0644\u0643\u0645\u064A\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631";
        errorLine.hidden = false;
        return;
      }
      sheet.close();
      await act(
        { type: "issue", itemId: itemSelect.value, qty: amount },
        (order) => order.issueMaterial(itemSelect.value, amount, "app"),
        "\u0627\u0644\u062E\u0627\u0645\u0629 \u0627\u062A\u0635\u0631\u0641\u062A"
      );
    });
    const sheet = openSheet({ title: "\u0635\u0631\u0641 \u062E\u0627\u0645\u0629", body: form, footer: h("div", {}, save) });
  }
  function openProduceSheet(ctx, moId, snap, act) {
    const qtyInput = textInput({ placeholder: snap.remainingQty, inputmode: "decimal" });
    const rejectInput = textInput({ value: "0", inputmode: "decimal" });
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    const save = h("button", { class: "btn btn-block", type: "button" }, "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062A\u0634\u063A\u064A\u0644\u0629");
    const form = h(
      "form",
      {},
      field({ label: "\u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u0646\u062A\u062C\u0629", input: qtyInput }),
      field({ label: "\u0627\u0644\u0647\u0627\u0644\u0643", input: rejectInput, hint: "\u0628\u064A\u062A\u0633\u062C\u0644 \u0641\u0627\u0642\u062F \u0625\u0646\u062A\u0627\u062C \u0628\u0633\u0628\u0628 \u0645\u0643\u062A\u0648\u0628" }),
      h("p", { class: "muted" }, `\u0627\u0644\u0645\u062A\u0628\u0642\u064A \u0645\u0646 \u0627\u0644\u0623\u0645\u0631 ${qty(snap.remainingQty)}`),
      errorLine
    );
    save.addEventListener("click", async () => {
      errorLine.hidden = true;
      const produced = (qtyInput.value || "").trim();
      const rejects = (rejectInput.value || "0").trim() || "0";
      if (!/^\d+(\.\d+)?$/.test(produced) || Number(produced) <= 0) {
        errorLine.textContent = "\u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u0646\u062A\u062C\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631";
        errorLine.hidden = false;
        return;
      }
      sheet.close();
      await act(
        { type: "produce", qty: produced, rejects },
        (order) => order.produceRun(produced, rejects, "app"),
        "\u0627\u0644\u062A\u0634\u063A\u064A\u0644\u0629 \u0627\u062A\u0633\u062C\u0644\u062A \u0628\u0631\u0642\u0645 \u062F\u0641\u0639\u0629"
      );
    });
    const sheet = openSheet({ title: "\u062A\u0633\u062C\u064A\u0644 \u0625\u0646\u062A\u0627\u062C", body: form, footer: h("div", {}, save) });
  }
  function openWasteSheet(ctx, moId, snap, act) {
    const kindSelect = select({
      value: "issue",
      items: Object.keys(WASTE_LABEL).map((kind) => ({ value: kind, label: WASTE_LABEL[kind] }))
    });
    const items = materialItems(ctx, snap);
    const itemSelect = select({ value: items[0]?.value, items });
    const qtyInput = textInput({ placeholder: "1", inputmode: "decimal" });
    const reasonInput = textInput({ placeholder: "\u0633\u0628\u0628 \u0627\u0644\u0641\u0627\u0642\u062F" });
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    const save = h("button", { class: "btn btn-block", type: "button" }, "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0641\u0627\u0642\u062F");
    const form = h(
      "form",
      {},
      field({ label: "\u0646\u0648\u0639 \u0627\u0644\u0641\u0627\u0642\u062F", input: kindSelect }),
      field({ label: "\u0627\u0644\u0635\u0646\u0641", input: itemSelect }),
      field({ label: "\u0627\u0644\u0643\u0645\u064A\u0629", input: qtyInput }),
      field({ label: "\u0627\u0644\u0633\u0628\u0628", input: reasonInput, hint: "\u0645\u0637\u0644\u0648\u0628\u060C \u0648\u0628\u064A\u062A\u0633\u062C\u0644 \u0645\u0639 \u0627\u0644\u0641\u0627\u0642\u062F" }),
      errorLine
    );
    save.addEventListener("click", async () => {
      errorLine.hidden = true;
      const amount = (qtyInput.value || "").trim();
      if (!/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) {
        errorLine.textContent = "\u0627\u0644\u0643\u0645\u064A\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631";
        errorLine.hidden = false;
        return;
      }
      sheet.close();
      await act(
        { type: "waste", kind: kindSelect.value, itemId: itemSelect.value, qty: amount, reason: reasonInput.value },
        (order) => order.recordWaste(kindSelect.value, itemSelect.value, amount, reasonInput.value, "app"),
        "\u0627\u0644\u0641\u0627\u0642\u062F \u0627\u062A\u0633\u062C\u0644 \u0628\u0633\u0628\u0628\u0647"
      );
    });
    const sheet = openSheet({ title: "\u062A\u0633\u062C\u064A\u0644 \u0641\u0627\u0642\u062F", body: form, footer: h("div", {}, save) });
  }
  function openQcRejectSheet(ctx, moId, snap, act) {
    const reasonInput = textInput({ placeholder: "\u0633\u0628\u0628 \u0627\u0644\u0631\u0641\u0636" });
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    const save = h("button", { class: "btn btn-block btn-danger", type: "button" }, "\u0631\u0641\u0636 \u0627\u0644\u062A\u0634\u063A\u064A\u0644\u0629");
    const form = h(
      "form",
      {},
      field({ label: "\u0633\u0628\u0628 \u0627\u0644\u0631\u0641\u0636", input: reasonInput }),
      h("p", { class: "muted" }, "\u0627\u0644\u0631\u0641\u0636 \u0628\u064A\u062D\u062C\u0632 \u0627\u0644\u062A\u0634\u063A\u064A\u0644\u0629\u060C \u0648\u0645\u064A\u0646\u0641\u0639\u0634 \u0627\u0644\u0623\u0645\u0631 \u064A\u062A\u0642\u0641\u0644 \u0628\u0639\u062F\u0647\u0627."),
      errorLine
    );
    save.addEventListener("click", async () => {
      errorLine.hidden = true;
      const reason = (reasonInput.value || "").trim();
      if (reason.length < 3) {
        errorLine.textContent = "\u0627\u0643\u062A\u0628 \u0633\u0628\u0628 \u0627\u0644\u0631\u0641\u0636";
        errorLine.hidden = false;
        return;
      }
      ctx.store.addQc({ moId, batchId: snap.runs[0]?.batchId ?? null, result: "fail", notes: reason });
      sheet.close();
      await act({ type: "qc_reject", reason }, (order) => order.rejectQc(reason, "app"), "\u0627\u0644\u062A\u0634\u063A\u064A\u0644\u0629 \u0627\u062A\u0631\u0641\u0636\u062A \u0648\u0645\u062D\u062C\u0648\u0632\u0629");
    });
    const sheet = openSheet({ title: "\u0631\u0641\u0636 \u0627\u0644\u062C\u0648\u062F\u0629", body: form, footer: h("div", {}, save) });
  }

  // ../../packages/services/src/accounting/posting.ts
  function normalizeLines(lines) {
    if (lines.length === 0) {
      fail("UNBALANCED_ENTRY", "\u0627\u0644\u0642\u064A\u062F \u0645\u0646 \u063A\u064A\u0631 \u0633\u0637\u0648\u0631");
    }
    const out = [];
    const debits = [];
    const credits = [];
    for (const line2 of lines) {
      const debit = parseDecimal(line2.debit ?? "0", COST_OUTPUT_SCALE, "debit");
      const credit = parseDecimal(line2.credit ?? "0", COST_OUTPUT_SCALE, "credit");
      if (debit < BigInt(0) || credit < BigInt(0)) {
        fail("UNBALANCED_ENTRY", "\u0627\u0644\u0645\u062F\u064A\u0646 \u0648\u0627\u0644\u062F\u0627\u0626\u0646 \u0645\u0627 \u064A\u0643\u0648\u0646\u0648\u0634 \u0633\u0627\u0644\u0628\u064A\u0646", { accountId: line2.accountId });
      }
      const debitSide = debit > BigInt(0);
      const creditSide = credit > BigInt(0);
      if (debitSide === creditSide) {
        fail("UNBALANCED_ENTRY", "\u0643\u0644 \u0633\u0637\u0631 \u0625\u0645\u0627 \u0645\u062F\u064A\u0646 \u0623\u0648 \u062F\u0627\u0626\u0646\u060C \u0645\u0634 \u0627\u0644\u0627\u062A\u0646\u064A\u0646 \u0648\u0645\u0634 \u0635\u0641\u0631", {
          accountId: line2.accountId
        });
      }
      debits.push(debit);
      credits.push(credit);
      out.push({
        accountId: line2.accountId,
        debit: formatDecimal(debit, COST_OUTPUT_SCALE),
        credit: formatDecimal(credit, COST_OUTPUT_SCALE),
        partyId: line2.partyId ?? null,
        costCenterId: line2.costCenterId ?? null,
        currency: line2.currency ?? "EGP",
        fxRate: line2.fxRate ?? "1",
        memo: line2.memo ?? null
      });
    }
    const totalDebit = sumMinor(debits);
    const totalCredit = sumMinor(credits);
    if (totalDebit !== totalCredit) {
      fail(
        "UNBALANCED_ENTRY",
        `\u0627\u0644\u0642\u064A\u062F \u063A\u064A\u0631 \u0645\u062A\u0648\u0627\u0632\u0646: \u0645\u062F\u064A\u0646 ${formatDecimal(totalDebit, COST_OUTPUT_SCALE)} \u0645\u0642\u0627\u0628\u0644 \u062F\u0627\u0626\u0646 ${formatDecimal(totalCredit, COST_OUTPUT_SCALE)}`,
        {
          totalDebit: formatDecimal(totalDebit, COST_OUTPUT_SCALE),
          totalCredit: formatDecimal(totalCredit, COST_OUTPUT_SCALE)
        }
      );
    }
    return {
      lines: out,
      totalDebit: formatDecimal(totalDebit, COST_OUTPUT_SCALE),
      totalCredit: formatDecimal(totalCredit, COST_OUTPUT_SCALE)
    };
  }
  function buildEntry(input) {
    const normalized = normalizeLines(input.lines);
    return {
      opId: input.opId,
      docNo: input.docNo ?? null,
      entryDate: input.entryDate,
      sourceDocType: input.sourceDocType,
      sourceDocId: input.sourceDocId,
      description: input.description,
      lines: normalized.lines,
      totalDebit: normalized.totalDebit,
      totalCredit: normalized.totalCredit
    };
  }
  function rule(rules, docType, key) {
    const found = rules[docType]?.[key];
    if (!found) {
      fail("UNKNOWN_POSTING_RULE", `\u0645\u0641\u064A\u0634 \u0642\u0627\u0639\u062F\u0629 \u062A\u0631\u062D\u064A\u0644 ${docType}.${key}`, { docType, key });
    }
    return typeof found === "string" ? { accountId: found } : found;
  }
  function line(rules, docType, key, side, extra = {}) {
    const found = rule(rules, docType, key);
    if (found.requiresCostCenter === true && !extra.costCenterId) {
      fail("COST_CENTER_REQUIRED", `\u0627\u0644\u062D\u0633\u0627\u0628 ${found.accountId} \u0628\u064A\u0637\u0644\u0628 \u0645\u0631\u0643\u0632 \u062A\u0643\u0644\u0641\u0629`, {
        accountId: found.accountId,
        docType,
        key
      });
    }
    return {
      accountId: found.accountId,
      debit: side.debit,
      credit: side.credit,
      partyId: extra.partyId ?? null,
      costCenterId: extra.costCenterId ?? null,
      memo: extra.memo ?? null
    };
  }
  function buildSalesInvoiceEntry(invoice, rules) {
    const revenue = parseDecimal(invoice.revenue, COST_OUTPUT_SCALE, "revenue");
    const tax = parseDecimal(invoice.taxTotal, COST_OUTPUT_SCALE, "taxTotal");
    const total = parseDecimal(invoice.total, COST_OUTPUT_SCALE, "total");
    const cogs = parseDecimal(invoice.cogs, COST_OUTPUT_SCALE, "cogs");
    if (revenue + tax !== total) {
      fail("UNBALANCED_ENTRY", "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629 \u0645\u0634 \u0628\u064A\u0633\u0627\u0648\u064A \u0627\u0644\u0625\u064A\u0631\u0627\u062F + \u0627\u0644\u0636\u0631\u064A\u0628\u0629", {
        revenue: formatDecimal(revenue, COST_OUTPUT_SCALE),
        tax: formatDecimal(tax, COST_OUTPUT_SCALE),
        total: formatDecimal(total, COST_OUTPUT_SCALE)
      });
    }
    const lines = [
      line(rules, "sales_invoice", "customers", { debit: formatDecimal(total, COST_OUTPUT_SCALE) }, {
        partyId: invoice.partyId,
        memo: `\u0641\u0627\u062A\u0648\u0631\u0629 ${invoice.docNo ?? invoice.invoiceId}`
      }),
      line(rules, "sales_invoice", "sales.revenue", { credit: formatDecimal(revenue, COST_OUTPUT_SCALE) }, {
        partyId: invoice.partyId,
        costCenterId: invoice.costCenterId ?? null,
        memo: "\u0625\u064A\u0631\u0627\u062F \u0645\u0628\u064A\u0639\u0627\u062A"
      })
    ];
    if (tax > BigInt(0)) {
      lines.push(
        line(rules, "sales_invoice", "tax.payable", { credit: formatDecimal(tax, COST_OUTPUT_SCALE) }, {
          memo: "\u0636\u0631\u064A\u0628\u0629 \u0642\u064A\u0645\u0629 \u0645\u0636\u0627\u0641\u0629 \u0645\u0633\u062A\u062D\u0642\u0629"
        })
      );
    }
    if (cogs > BigInt(0)) {
      const posted = parseDecimal(roundMoney(formatDecimal(cogs, COST_OUTPUT_SCALE)), COST_OUTPUT_SCALE);
      const gap = cogs - posted;
      lines.push(
        line(rules, "sales_invoice", "cogs", { debit: formatDecimal(posted, COST_OUTPUT_SCALE) }, {
          costCenterId: invoice.costCenterId ?? null,
          memo: "\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0645\u0628\u064A\u0639\u0627\u062A"
        }),
        line(rules, "sales_invoice", "inventory.finished", { credit: formatDecimal(cogs, COST_OUTPUT_SCALE) }, {
          memo: "\u062E\u0635\u0645 \u0645\u062E\u0632\u0648\u0646 \u0645\u0646\u062A\u062C \u062A\u0627\u0645"
        })
      );
      if (gap !== BigInt(0)) {
        lines.push(
          line(
            rules,
            "sales_invoice",
            "rounding",
            gap > BigInt(0) ? { debit: formatDecimal(gap, COST_OUTPUT_SCALE) } : { credit: formatDecimal(-gap, COST_OUTPUT_SCALE) },
            { memo: "\u0641\u0631\u0642 \u062A\u0642\u0631\u064A\u0628 \u0623\u0642\u0644 \u0645\u0646 \u0642\u0631\u0634" }
          )
        );
      }
    }
    return buildEntry({
      opId: `invoice:${invoice.invoiceId}`,
      docNo: invoice.docNo ?? null,
      entryDate: invoice.invoiceDate,
      sourceDocType: "sales_invoice",
      sourceDocId: invoice.invoiceId,
      description: "\u0642\u064A\u062F \u0641\u0627\u062A\u0648\u0631\u0629 \u0645\u0628\u064A\u0639\u0627\u062A",
      lines
    });
  }
  function buildPurchaseReceiptEntry(input, rules) {
    const net = parseDecimal(input.net, COST_OUTPUT_SCALE, "net");
    const tax = parseDecimal(input.purchaseTax, COST_OUTPUT_SCALE, "purchaseTax");
    const total = parseDecimal(input.total, COST_OUTPUT_SCALE, "total");
    if (net + tax !== total) {
      fail("UNBALANCED_ENTRY", "\u0642\u064A\u0645\u0629 \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645 \u0645\u0634 \u0645\u062A\u0633\u0642\u0629", { net: input.net, tax: input.purchaseTax, total: input.total });
    }
    const lines = [
      line(rules, "purchase_receipt", "inventory", { debit: formatDecimal(net, COST_OUTPUT_SCALE) }, {
        memo: "\u0645\u062E\u0632\u0648\u0646 \u0645\u0633\u062A\u0644\u0645"
      })
    ];
    if (tax > BigInt(0)) {
      lines.push(
        line(rules, "purchase_receipt", "purchase.tax", { debit: formatDecimal(tax, COST_OUTPUT_SCALE) }, {
          memo: "\u0636\u0631\u064A\u0628\u0629 \u0645\u0634\u062A\u0631\u064A\u0627\u062A"
        })
      );
    }
    lines.push(
      line(rules, "purchase_receipt", "suppliers", { credit: formatDecimal(total, COST_OUTPUT_SCALE) }, {
        partyId: input.supplierId,
        memo: "\u0645\u0648\u0631\u062F\u0648\u0646"
      })
    );
    return buildEntry({
      opId: `receipt:${input.receiptId}`,
      docNo: input.docNo ?? null,
      entryDate: input.receiptDate,
      sourceDocType: "goods_receipt",
      sourceDocId: input.receiptId,
      description: "\u0642\u064A\u062F \u0627\u0633\u062A\u0644\u0627\u0645 \u0645\u0634\u062A\u0631\u064A\u0627\u062A",
      lines
    });
  }

  // src/accounts.ts
  var ACCOUNT_NAME = {
    "1101": "\u0639\u0645\u0644\u0627\u0621",
    "1301": "\u0645\u062E\u0632\u0648\u0646 \u0645\u0646\u062A\u062C \u062A\u0627\u0645",
    "1304": "\u0645\u062E\u0632\u0648\u0646 \u062E\u0627\u0645\u0627\u062A",
    "1401": "\u0636\u0631\u064A\u0628\u0629 \u0645\u0634\u062A\u0631\u064A\u0627\u062A",
    "2101": "\u0645\u0648\u0631\u062F\u0648\u0646",
    "4101": "\u0625\u064A\u0631\u0627\u062F\u0627\u062A \u0645\u0628\u064A\u0639\u0627\u062A",
    "5101": "\u062A\u0643\u0644\u0641\u0629 \u0645\u0628\u064A\u0639\u0627\u062A",
    "5901": "\u0641\u0631\u0648\u0642 \u062A\u0642\u0631\u064A\u0628"
  };
  var SALES_RULES = {
    sales_invoice: {
      customers: "1101",
      "sales.revenue": "4101",
      cogs: "5101",
      "inventory.finished": "1301",
      rounding: "5901"
    }
  };
  var PURCHASE_RULES = {
    purchase_receipt: {
      inventory: "1304",
      "purchase.tax": "1401",
      suppliers: "2101"
    }
  };
  function accountLabel(accountId) {
    return ACCOUNT_NAME[accountId] ?? accountId;
  }

  // src/purchasing.ts
  var PO_STATUS = {
    draft: "\u0645\u0633\u0648\u062F\u0629",
    partial: "\u0645\u0633\u062A\u0644\u0645 \u062C\u0632\u0626\u064A",
    received: "\u0645\u0633\u062A\u0644\u0645 \u0628\u0627\u0644\u0643\u0627\u0645\u0644",
    invoiced: "\u0645\u0641\u0648\u062A\u0631"
  };
  function renderPurchasing(ctx) {
    const suppliers = ctx.store.listSuppliers();
    const orders = ctx.store.poList();
    const wrapper = h("section", {});
    const suppliersCard = h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u0645\u0648\u0631\u062F\u0648\u0646"));
    if (suppliers.length === 0) {
      const add = h("button", { class: "btn btn-block", type: "button" }, "+ \u0645\u0648\u0631\u062F");
      add.addEventListener("click", () => openSupplierSheet(ctx));
      suppliersCard.append(h("p", { class: "muted" }, "\u0645\u0641\u064A\u0634 \u0645\u0648\u0631\u062F\u064A\u0646 \u0644\u0633\u0647."), add);
    } else {
      const kv = h("div", { class: "kv" });
      for (const supplier of suppliers) {
        const row2 = h(
          "div",
          {},
          h("dt", {}, `${supplier.name_ar} \xB7 ${supplier.code}`),
          h("dd", {}, `\u0631\u0635\u064A\u062F ${money(supplier.balance)}`)
        );
        row2.style.cursor = "pointer";
        row2.addEventListener("click", () => openSupplierSheet(ctx, supplier));
        kv.append(row2);
      }
      suppliersCard.append(kv);
      const add = h("button", { class: "btn btn-ghost btn-block", type: "button", style: "margin-top:10px" }, "+ \u0645\u0648\u0631\u062F");
      add.addEventListener("click", () => openSupplierSheet(ctx));
      suppliersCard.append(add);
    }
    wrapper.append(suppliersCard);
    const ordersCard = h("div", { class: "card" }, h("h3", {}, "\u0623\u0648\u0627\u0645\u0631 \u0627\u0644\u0634\u0631\u0627\u0621"));
    if (orders.length === 0) {
      ordersCard.append(h("p", { class: "muted" }, "\u0645\u0641\u064A\u0634 \u0623\u0648\u0627\u0645\u0631 \u0634\u0631\u0627\u0621. \u0623\u0648\u0644 \u0623\u0645\u0631 \u0628\u064A\u0645\u0634\u064A \u0639\u0644\u0649 \u0627\u0633\u062A\u0644\u0627\u0645 \u0648\u0641\u0627\u062A\u0648\u0631\u0629."));
    } else {
      const list = h("ul", { class: "list" });
      for (const order of orders) {
        const button = h(
          "button",
          { class: "row", type: "button" },
          h("span", { class: "row-avatar" }, "\u0634"),
          h(
            "span",
            { class: "row-body" },
            h("span", { class: "row-title" }, `${order.doc_no} \xB7 ${order.supplier_name}`),
            h(
              "span",
              { class: "row-meta" },
              h("span", { class: "chip chip-muted" }, formatDate(order.order_date)),
              h("span", { class: "chip" }, PO_STATUS[order.status] ?? order.status)
            )
          ),
          h("span", { class: "row-end" }, money(order.total), h("small", {}, "\u062C\u0646\u064A\u0647"))
        );
        button.addEventListener("click", () => ctx.openPo(order.id));
        list.append(h("li", {}, button));
      }
      ordersCard.append(list);
    }
    wrapper.append(ordersCard);
    return wrapper;
  }
  function openSupplierSheet(ctx, supplier) {
    const nameInput = textInput({ value: supplier?.name_ar ?? "", placeholder: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0648\u0631\u062F" });
    const codeInput = textInput({ value: supplier?.code ?? "", placeholder: "SUP-001" });
    const phoneInput = textInput({ value: supplier?.phone ?? "", placeholder: "01xxxxxxxxx" });
    const openingInput = textInput({ value: supplier?.opening_balance ?? "0", inputmode: "decimal" });
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    const save = h("button", { class: "btn btn-block", type: "button" }, supplier ? "\u062D\u0641\u0638 \u0627\u0644\u062A\u0639\u062F\u064A\u0644" : "\u062D\u0641\u0638 \u0627\u0644\u0645\u0648\u0631\u062F");
    const form = h(
      "form",
      {},
      field({ label: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0648\u0631\u062F", input: nameInput }),
      field({ label: "\u0627\u0644\u0643\u0648\u062F", input: codeInput }),
      field({ label: "\u0627\u0644\u0647\u0627\u062A\u0641", input: phoneInput }),
      field({ label: "\u0631\u0635\u064A\u062F \u0627\u0641\u062A\u062A\u0627\u062D\u064A", input: openingInput, hint: "\u0628\u064A\u062A\u0636\u0627\u0641 \u0639\u0644\u0649 \u0631\u0635\u064A\u062F \u0627\u0644\u0641\u0648\u0627\u062A\u064A\u0631" }),
      errorLine
    );
    save.addEventListener("click", async () => {
      errorLine.hidden = true;
      const fail2 = (message) => {
        errorLine.textContent = message;
        errorLine.hidden = false;
      };
      const name = nameInput.value.trim();
      if (name.length < 2) return fail2("\u0627\u0643\u062A\u0628 \u0627\u0633\u0645 \u0627\u0644\u0645\u0648\u0631\u062F");
      const code = codeInput.value.trim();
      if (code === "") return fail2("\u0627\u0643\u062A\u0628 \u0643\u0648\u062F \u0627\u0644\u0645\u0648\u0631\u062F");
      if (!supplier && ctx.store.supplierCodeTaken(code)) return fail2("\u0627\u0644\u0643\u0648\u062F \u0645\u0633\u062A\u062E\u062F\u0645 \u0644\u0645\u0648\u0631\u062F \u062A\u0627\u0646\u064A");
      const opening = (openingInput.value || "0").trim() || "0";
      if (!/^\d+(\.\d+)?$/.test(opening)) return fail2("\u0627\u0644\u0631\u0635\u064A\u062F \u0627\u0644\u0627\u0641\u062A\u062A\u0627\u062D\u064A \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0631\u0642\u0645");
      try {
        if (supplier) {
          ctx.store.updateSupplier(supplier.id, { name_ar: name, phone: phoneInput.value.trim(), opening_balance: Number(opening).toFixed(4) });
        } else {
          ctx.store.insertSupplier({ code, name_ar: name, phone: phoneInput.value.trim(), opening_balance: Number(opening).toFixed(4) });
        }
        await ctx.store.persist();
      } catch (error) {
        return fail2(errorText(error));
      }
      sheet.close();
      ctx.refresh();
      toast(supplier ? "\u0627\u0644\u0645\u0648\u0631\u062F \u0627\u062A\u0639\u062F\u0644" : "\u0627\u0644\u0645\u0648\u0631\u062F \u0627\u062A\u062D\u0641\u0638");
    });
    const sheet = openSheet({ title: supplier ? "\u062A\u0639\u062F\u064A\u0644 \u0645\u0648\u0631\u062F" : "\u0645\u0648\u0631\u062F \u062C\u062F\u064A\u062F", body: form, footer: h("div", {}, save) });
  }
  function openPoSheet(ctx) {
    const suppliers = ctx.store.listSuppliers();
    const materials = ctx.store.listMaterials();
    if (suppliers.length === 0) {
      openSheet({ title: "\u0623\u0645\u0631 \u0634\u0631\u0627\u0621", body: h("p", { class: "muted" }, "\u0645\u062D\u062A\u0627\u062C \u0645\u0648\u0631\u062F \u0627\u0644\u0623\u0648\u0644.") });
      return;
    }
    if (materials.length === 0) {
      openSheet({ title: "\u0623\u0645\u0631 \u0634\u0631\u0627\u0621", body: h("p", { class: "muted" }, "\u0645\u062D\u062A\u0627\u062C \u062E\u0627\u0645\u0627\u062A \u0627\u0644\u0623\u0648\u0644.") });
      return;
    }
    const supplierSelect = select({
      value: suppliers[0].id,
      items: suppliers.map((supplier) => ({ value: supplier.id, label: `${supplier.code} \xB7 ${supplier.name_ar}` }))
    });
    const itemSelect = select({
      value: materials[0].id,
      items: materials.map((material) => ({ value: material.id, label: material.name_ar }))
    });
    const qtyInput = textInput({ placeholder: "50", inputmode: "decimal" });
    const priceInput = textInput({ placeholder: "0.30", inputmode: "decimal" });
    const lines = [];
    const linesBox = h("div", { class: "kv" });
    const totalLine = h("p", { class: "muted" }, "\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A 0.00");
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    const refreshLines = () => {
      linesBox.replaceChildren();
      for (const line2 of lines) {
        linesBox.append(h("div", {}, h("dt", {}, line2.label), h("dd", {}, `${qty(line2.qty)} \xD7 ${money(line2.unitPrice)}`)));
      }
      const total = lines.reduce((sum, line2) => sum + Number(line2.qty) * Number(line2.unitPrice), 0);
      totalLine.textContent = `\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A ${money(total.toFixed(4))}`;
    };
    const addLine = h("button", { class: "btn btn-ghost btn-block", type: "button" }, "\u0623\u0636\u0641 \u0633\u0637\u0631");
    addLine.addEventListener("click", () => {
      errorLine.hidden = true;
      const amount = (qtyInput.value || "").trim();
      const price = (priceInput.value || "").trim();
      if (!/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) {
        errorLine.textContent = "\u0627\u0644\u0643\u0645\u064A\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631";
        errorLine.hidden = false;
        return;
      }
      if (!/^\d+(\.\d+)?$/.test(price) || Number(price) <= 0) {
        errorLine.textContent = "\u0627\u0644\u0633\u0639\u0631 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0631\u0642\u0645 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631";
        errorLine.hidden = false;
        return;
      }
      const material = materials.find((row2) => row2.id === itemSelect.value);
      lines.push({
        itemId: material.id,
        qty: amount,
        unitPrice: Number(price).toFixed(4),
        label: `${material.name_ar} (${unitLabel(material.base_unit_id)})`
      });
      qtyInput.value = "";
      priceInput.value = "";
      refreshLines();
    });
    const save = h("button", { class: "btn btn-block", type: "button" }, "\u062D\u0641\u0638 \u0623\u0645\u0631 \u0627\u0644\u0634\u0631\u0627\u0621");
    save.addEventListener("click", async () => {
      if (lines.length === 0) {
        errorLine.textContent = "\u0623\u0636\u0641 \u0633\u0637\u0631 \u0648\u0627\u062D\u062F \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644";
        errorLine.hidden = false;
        return;
      }
      const id = ctx.store.createPo({
        supplierId: supplierSelect.value,
        lines: lines.map((line2) => ({ itemId: line2.itemId, qty: line2.qty, unitPrice: line2.unitPrice }))
      });
      await ctx.store.persist();
      sheet.close();
      ctx.openPo(id);
    });
    const form = h(
      "form",
      {},
      field({ label: "\u0627\u0644\u0645\u0648\u0631\u062F", input: supplierSelect }),
      field({ label: "\u0627\u0644\u062E\u0627\u0645\u0629", input: itemSelect }),
      field({ label: "\u0627\u0644\u0643\u0645\u064A\u0629", input: qtyInput }),
      field({ label: "\u0633\u0639\u0631 \u0627\u0644\u0648\u062D\u062F\u0629", input: priceInput }),
      addLine,
      linesBox,
      totalLine,
      errorLine
    );
    const sheet = openSheet({ title: "\u0623\u0645\u0631 \u0634\u0631\u0627\u0621 \u062C\u062F\u064A\u062F", body: form, footer: h("div", {}, save) });
  }
  function renderPo(ctx, poId) {
    const po = ctx.store.poRow(poId);
    if (!po) {
      window.location.hash = "#/purchasing";
      return h("div", {});
    }
    const lines = ctx.store.poLines(poId);
    const invoices = ctx.store.purchaseInvoices(poId);
    const wrapper = h("section", {});
    wrapper.append(
      h(
        "div",
        { class: "card" },
        h("h3", {}, po.doc_no),
        h(
          "div",
          { class: "kv" },
          h("div", {}, h("dt", {}, "\u0627\u0644\u0645\u0648\u0631\u062F"), h("dd", {}, po.supplier_name)),
          h("div", {}, h("dt", {}, "\u0627\u0644\u062D\u0627\u0644\u0629"), h("dd", {}, PO_STATUS[po.status] ?? po.status)),
          h("div", {}, h("dt", {}, "\u0627\u0644\u062A\u0627\u0631\u064A\u062E"), h("dd", {}, formatDate(po.order_date))),
          h("div", {}, h("dt", {}, "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0623\u0645\u0631"), h("dd", {}, money(po.total)))
        )
      )
    );
    const linesCard = h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u0633\u0637\u0648\u0631 \u0648\u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645"));
    for (const line2 of lines) {
      const remaining = (Number(line2.qty) - Number(line2.received_qty)).toFixed(3);
      const rowBox = h(
        "div",
        { class: "kv" },
        h(
          "div",
          {},
          h("dt", {}, line2.name_ar),
          h("dd", {}, `\u0645\u0637\u0644\u0648\u0628 ${qty(line2.qty)} \xB7 \u0645\u0633\u062A\u0644\u0645 ${qty(line2.received_qty)} \xB7 \u0628\u0627\u0642\u064A ${qty(remaining)}`)
        )
      );
      linesCard.append(rowBox);
      if (Number(remaining) > 0 && po.status !== "invoiced") {
        const receive = h("button", { class: "btn btn-ghost btn-block", type: "button", style: "margin:4px 0 10px" }, `\u0627\u0633\u062A\u0644\u0627\u0645 ${line2.name_ar}`);
        receive.addEventListener("click", () => openReceiveSheet(ctx, po, line2, remaining));
        linesCard.append(receive);
      }
    }
    wrapper.append(linesCard);
    const actions = h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629"));
    const received = ctx.store.poReceivedValue(poId);
    actions.append(h("p", { class: "muted" }, `\u0642\u064A\u0645\u0629 \u0627\u0644\u0645\u0633\u062A\u0644\u0645 ${money(received)}`));
    if (invoices.length > 0) {
      const kv = h("div", { class: "kv" });
      for (const invoice of invoices) {
        kv.append(
          h("div", {}, h("dt", {}, `${invoice.doc_no} \xB7 ${formatDate(invoice.invoice_date)}`), h("dd", {}, money(invoice.total)))
        );
      }
      actions.append(kv);
    } else if (Number(received) > 0) {
      const invoice = h("button", { class: "btn btn-block", type: "button" }, "\u0641\u0627\u062A\u0648\u0631\u0629 \u0634\u0631\u0627\u0621 \u0645\u0646 \u0627\u0644\u0645\u0633\u062A\u0644\u0645");
      invoice.addEventListener("click", async () => {
        try {
          const entry = buildPurchaseReceiptEntry(
            {
              receiptId: poId,
              docNo: po.doc_no,
              receiptDate: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
              net: received,
              purchaseTax: "0",
              total: received,
              supplierId: po.supplier_id
            },
            PURCHASE_RULES
          );
          const entryId = ctx.store.postEntry(entry);
          ctx.store.createPurchaseInvoice({
            poId,
            supplierId: po.supplier_id,
            docNo: `PINV-${po.doc_no.replace("PO-", "")}`,
            net: received,
            total: received,
            entryId
          });
          ctx.store.setPoStatus(poId, "invoiced");
          await ctx.store.persist();
          ctx.refresh();
          toast("\u0641\u0627\u062A\u0648\u0631\u0629 \u0627\u0644\u0634\u0631\u0627\u0621 \u0648\u0627\u0644\u0642\u064A\u062F \u0627\u062A\u0633\u062C\u0644\u0648\u0627");
        } catch (error) {
          toast(errorText(error), true);
        }
      });
      actions.append(invoice);
    } else {
      actions.append(h("p", { class: "muted" }, "\u0627\u0633\u062A\u0644\u0645 \u0627\u0644\u0623\u0648\u0644 \u0639\u0634\u0627\u0646 \u062A\u0639\u0645\u0644 \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629."));
    }
    wrapper.append(actions);
    return wrapper;
  }
  function openReceiveSheet(ctx, po, line2, remaining) {
    const qtyInput = textInput({ value: remaining, inputmode: "decimal" });
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    const save = h("button", { class: "btn btn-block", type: "button" }, "\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645");
    const form = h(
      "form",
      {},
      field({ label: "\u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u0633\u062A\u0644\u0645\u0629", input: qtyInput, hint: `\u0627\u0644\u0628\u0627\u0642\u064A ${remaining}` }),
      h("p", { class: "muted" }, "\u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645 \u0628\u064A\u062F\u062E\u0644 \u0627\u0644\u0645\u062E\u0632\u0646 \u0628\u062D\u0631\u0643\u0629\u060C \u0648\u0633\u0639\u0631 \u0627\u0644\u0648\u062D\u062F\u0629 \u0628\u064A\u0628\u0642\u0649 \u0622\u062E\u0631 \u0633\u0639\u0631 \u0634\u0631\u0627\u0621."),
      errorLine
    );
    save.addEventListener("click", async () => {
      errorLine.hidden = true;
      const amount = (qtyInput.value || "").trim();
      if (!/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) {
        errorLine.textContent = "\u0627\u0644\u0643\u0645\u064A\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631";
        errorLine.hidden = false;
        return;
      }
      try {
        ctx.store.receivePoLine({
          poId: po.id,
          lineId: line2.id,
          qty: amount,
          unitCost: line2.unit_price,
          docNo: po.doc_no
        });
        await ctx.store.persist();
      } catch (error) {
        errorLine.textContent = errorText(error);
        errorLine.hidden = false;
        return;
      }
      sheet.close();
      ctx.refresh();
      toast("\u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645 \u0627\u062A\u0633\u062C\u0644 \u0641\u064A \u0627\u0644\u0645\u062E\u0632\u0646");
    });
    const sheet = openSheet({ title: `\u0627\u0633\u062A\u0644\u0627\u0645 ${line2.name_ar}`, body: form, footer: h("div", {}, save) });
  }

  // src/sales.ts
  var QUOTE_STATUS = {
    draft: "\u0639\u0631\u0636",
    converted: "\u0627\u062A\u062D\u0648\u0644 \u0644\u0641\u0627\u062A\u0648\u0631\u0629",
    cancelled: "\u0645\u0644\u063A\u064A"
  };
  function today() {
    return (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  }
  function prepareLines(store2, lines) {
    return lines.map((line2) => {
      const formula = store2.formulaForProduct(line2.itemId);
      if (!formula) throw new Error("\u0627\u0644\u0645\u0646\u062A\u062C \u062F\u0647 \u0645\u0634 \u0645\u0631\u0628\u0648\u0637 \u0628\u062A\u0631\u0643\u064A\u0628\u0629\u060C \u0641\u062A\u0643\u0644\u0641\u062A\u0647 \u0645\u0634 \u0645\u0639\u0631\u0648\u0641\u0629");
      const unitCost = store2.productCostPerKg(formula.formula.id);
      return {
        itemId: line2.itemId,
        qty: line2.qty,
        unitPrice: line2.unitPrice,
        unitCost,
        lineTotal: (Number(line2.qty) * Number(line2.unitPrice)).toFixed(4),
        cogs: costOfSales(line2.qty, unitCost)
      };
    });
  }
  function postSale(store2, input) {
    const prepared = prepareLines(store2, input.lines);
    const total = prepared.reduce((sum, line2) => sum + Number(line2.lineTotal), 0).toFixed(4);
    const cogs = prepared.reduce((sum, line2) => sum + Number(line2.cogs), 0).toFixed(4);
    const invoiceId = `inv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const docNo = store2.nextInvoiceNo();
    const entry = buildSalesInvoiceEntry(
      {
        invoiceId,
        docNo,
        invoiceDate: today(),
        revenue: total,
        taxTotal: "0",
        total,
        cogs,
        partyId: input.customerId ?? "CASH",
        costCenterId: null
      },
      SALES_RULES
    );
    store2.createMultiLineInvoice({
      invoiceId,
      docNo,
      date: today(),
      customerId: input.customerId,
      shiftId: input.shiftId,
      total,
      cogs,
      lines: prepared.map((line2) => ({
        itemId: line2.itemId,
        qty: line2.qty,
        unitPrice: line2.unitPrice,
        unitCost: line2.unitCost,
        lineTotal: line2.lineTotal
      })),
      entry
    });
    return { docNo, total, cogs };
  }
  function renderSales(ctx) {
    const customers = ctx.store.listCustomers();
    const quotes = ctx.store.quoteList();
    const returns = ctx.store.salesReturnList();
    const wrapper = h("section", {});
    const customersCard = h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u0639\u0645\u0644\u0627\u0621"));
    if (customers.length === 0) {
      const add = h("button", { class: "btn btn-block", type: "button" }, "+ \u0639\u0645\u064A\u0644");
      add.addEventListener("click", () => openCustomerSheet(ctx));
      customersCard.append(h("p", { class: "muted" }, "\u0645\u0641\u064A\u0634 \u0639\u0645\u0644\u0627\u0621 \u0644\u0633\u0647."), add);
    } else {
      const kv = h("div", { class: "kv" });
      for (const customer of customers) {
        const row2 = h("div", {}, h("dt", {}, `${customer.name_ar} \xB7 ${customer.code}`), h("dd", {}, `\u0631\u0635\u064A\u062F ${money(customer.balance)}`));
        row2.style.cursor = "pointer";
        row2.addEventListener("click", () => openCustomerSheet(ctx, customer));
        kv.append(row2);
      }
      customersCard.append(kv);
      const add = h("button", { class: "btn btn-ghost btn-block", type: "button", style: "margin-top:10px" }, "+ \u0639\u0645\u064A\u0644");
      add.addEventListener("click", () => openCustomerSheet(ctx));
      customersCard.append(add);
    }
    wrapper.append(customersCard);
    const quotesCard = h("div", { class: "card" }, h("h3", {}, "\u0639\u0631\u0648\u0636 \u0627\u0644\u0623\u0633\u0639\u0627\u0631"));
    if (quotes.length === 0) {
      quotesCard.append(h("p", { class: "muted" }, "\u0645\u0641\u064A\u0634 \u0639\u0631\u0648\u0636 \u0623\u0633\u0639\u0627\u0631. \u0627\u0644\u0639\u0631\u0636 \u0628\u064A\u062A\u062D\u0648\u0644 \u0644\u0641\u0627\u062A\u0648\u0631\u0629 \u0628\u0636\u063A\u0637\u0629."));
    } else {
      const list = h("ul", { class: "list" });
      for (const quote of quotes) {
        const button = h(
          "button",
          { class: "row", type: "button" },
          h("span", { class: "row-avatar" }, "\u0639"),
          h(
            "span",
            { class: "row-body" },
            h("span", { class: "row-title" }, `${quote.doc_no} \xB7 ${quote.customer_name}`),
            h("span", { class: "row-meta" }, h("span", { class: "chip chip-muted" }, formatDate(quote.quote_date)), h("span", { class: "chip" }, QUOTE_STATUS[quote.status] ?? quote.status))
          ),
          h("span", { class: "row-end" }, money(quote.total), h("small", {}, "\u062C\u0646\u064A\u0647"))
        );
        button.addEventListener("click", () => ctx.openQuote(quote.id));
        list.append(h("li", {}, button));
      }
      quotesCard.append(list);
    }
    wrapper.append(quotesCard);
    const returnCard = h("div", { class: "card" }, h("h3", {}, "\u0645\u0631\u062A\u062C\u0639 \u0628\u064A\u0639"));
    const returnButton = h("button", { class: "btn btn-ghost btn-block", type: "button" }, "+ \u0645\u0631\u062A\u062C\u0639");
    returnButton.addEventListener("click", () => openReturnSheet(ctx));
    returnCard.append(h("p", { class: "muted" }, "\u0627\u0644\u0645\u0631\u062A\u062C\u0639 \u0628\u064A\u0631\u062C\u0639 \u0627\u0644\u0645\u0646\u062A\u062C \u0644\u0644\u0645\u062E\u0632\u0646 \u0648\u064A\u0639\u0643\u0633 \u0627\u0644\u0642\u064A\u062F."), returnButton);
    wrapper.append(returnCard);
    if (returns.length > 0) {
      const returnsCard = h("div", { class: "card" }, h("h3", {}, "\u0645\u0631\u062A\u062C\u0639\u0627\u062A"));
      const kv = h("div", { class: "kv" });
      for (const entry of returns) {
        kv.append(h("div", {}, h("dt", {}, `${entry.doc_no} \xB7 ${entry.customer_name}`), h("dd", {}, money(entry.total))));
      }
      returnsCard.append(kv);
      wrapper.append(returnsCard);
    }
    return wrapper;
  }
  function openCustomerSheet(ctx, customer) {
    const nameInput = textInput({ value: customer?.name_ar ?? "", placeholder: "\u0627\u0633\u0645 \u0627\u0644\u0639\u0645\u064A\u0644" });
    const codeInput = textInput({ value: customer?.code ?? "", placeholder: "CUS-001" });
    const phoneInput = textInput({ value: customer?.phone ?? "", placeholder: "01xxxxxxxxx" });
    const openingInput = textInput({ value: customer?.opening_balance ?? "0", inputmode: "decimal" });
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    const save = h("button", { class: "btn btn-block", type: "button" }, customer ? "\u062D\u0641\u0638 \u0627\u0644\u062A\u0639\u062F\u064A\u0644" : "\u062D\u0641\u0638 \u0627\u0644\u0639\u0645\u064A\u0644");
    const form = h(
      "form",
      {},
      field({ label: "\u0627\u0633\u0645 \u0627\u0644\u0639\u0645\u064A\u0644", input: nameInput }),
      field({ label: "\u0627\u0644\u0643\u0648\u062F", input: codeInput }),
      field({ label: "\u0627\u0644\u0647\u0627\u062A\u0641", input: phoneInput }),
      field({ label: "\u0631\u0635\u064A\u062F \u0627\u0641\u062A\u062A\u0627\u062D\u064A", input: openingInput }),
      errorLine
    );
    save.addEventListener("click", async () => {
      errorLine.hidden = true;
      const fail2 = (message) => {
        errorLine.textContent = message;
        errorLine.hidden = false;
      };
      const name = nameInput.value.trim();
      if (name.length < 2) return fail2("\u0627\u0643\u062A\u0628 \u0627\u0633\u0645 \u0627\u0644\u0639\u0645\u064A\u0644");
      const code = codeInput.value.trim();
      if (code === "") return fail2("\u0627\u0643\u062A\u0628 \u0643\u0648\u062F \u0627\u0644\u0639\u0645\u064A\u0644");
      if (!customer && ctx.store.customerCodeTaken(code)) return fail2("\u0627\u0644\u0643\u0648\u062F \u0645\u0633\u062A\u062E\u062F\u0645 \u0644\u0639\u0645\u064A\u0644 \u062A\u0627\u0646\u064A");
      const opening = (openingInput.value || "0").trim() || "0";
      if (!/^\d+(\.\d+)?$/.test(opening)) return fail2("\u0627\u0644\u0631\u0635\u064A\u062F \u0627\u0644\u0627\u0641\u062A\u062A\u0627\u062D\u064A \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0631\u0642\u0645");
      if (customer) {
        ctx.store.updateCustomer(customer.id, { name_ar: name, phone: phoneInput.value.trim(), opening_balance: Number(opening).toFixed(4) });
      } else {
        ctx.store.insertCustomer({ code, name_ar: name, phone: phoneInput.value.trim(), opening_balance: Number(opening).toFixed(4) });
      }
      await ctx.store.persist();
      sheet.close();
      ctx.refresh();
      toast(customer ? "\u0627\u0644\u0639\u0645\u064A\u0644 \u0627\u062A\u0639\u062F\u0644" : "\u0627\u0644\u0639\u0645\u064A\u0644 \u0627\u062A\u062D\u0641\u0638");
    });
    const sheet = openSheet({ title: customer ? "\u062A\u0639\u062F\u064A\u0644 \u0639\u0645\u064A\u0644" : "\u0639\u0645\u064A\u0644 \u062C\u062F\u064A\u062F", body: form, footer: h("div", {}, save) });
  }
  function openQuoteSheet(ctx) {
    const customers = ctx.store.listCustomers();
    const products = ctx.store.listFinishedProducts();
    if (customers.length === 0) {
      openSheet({ title: "\u0639\u0631\u0636 \u0633\u0639\u0631", body: h("p", { class: "muted" }, "\u0645\u062D\u062A\u0627\u062C \u0639\u0645\u064A\u0644 \u0627\u0644\u0623\u0648\u0644.") });
      return;
    }
    if (products.length === 0) {
      openSheet({ title: "\u0639\u0631\u0636 \u0633\u0639\u0631", body: h("p", { class: "muted" }, "\u0645\u062D\u062A\u0627\u062C \u0645\u0646\u062A\u062C \u0646\u0647\u0627\u0626\u064A \u0627\u0644\u0623\u0648\u0644 (\u0645\u0646 \u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629).") });
      return;
    }
    const customerSelect = select({ value: customers[0].id, items: customers.map((c) => ({ value: c.id, label: `${c.code} \xB7 ${c.name_ar}` })) });
    const itemSelect = select({ value: products[0].id, items: products.map((p) => ({ value: p.id, label: p.name_ar })) });
    const qtyInput = textInput({ placeholder: "10", inputmode: "decimal" });
    const priceInput = textInput({ placeholder: "25", inputmode: "decimal" });
    const lines = [];
    const linesBox = h("div", { class: "kv" });
    const totalLine = h("p", { class: "muted" }, "\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A 0.00");
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    const refreshLines = () => {
      linesBox.replaceChildren();
      for (const line2 of lines) linesBox.append(h("div", {}, h("dt", {}, line2.label), h("dd", {}, `${qty(line2.qty)} \xD7 ${money(line2.unitPrice)}`)));
      totalLine.textContent = `\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A ${money(lines.reduce((sum, l) => sum + Number(l.qty) * Number(l.unitPrice), 0).toFixed(4))}`;
    };
    const addLine = h("button", { class: "btn btn-ghost btn-block", type: "button" }, "\u0623\u0636\u0641 \u0633\u0637\u0631");
    addLine.addEventListener("click", () => {
      errorLine.hidden = true;
      const amount = (qtyInput.value || "").trim();
      const price = (priceInput.value || "").trim();
      if (!/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) {
        errorLine.textContent = "\u0627\u0644\u0643\u0645\u064A\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631";
        errorLine.hidden = false;
        return;
      }
      if (!/^\d+(\.\d+)?$/.test(price) || Number(price) <= 0) {
        errorLine.textContent = "\u0627\u0644\u0633\u0639\u0631 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0631\u0642\u0645 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631";
        errorLine.hidden = false;
        return;
      }
      const product = products.find((row2) => row2.id === itemSelect.value);
      lines.push({ itemId: product.id, qty: amount, unitPrice: Number(price).toFixed(4), label: `${product.name_ar} (${unitLabel(product.base_unit_id)})` });
      qtyInput.value = "";
      priceInput.value = "";
      refreshLines();
    });
    const save = h("button", { class: "btn btn-block", type: "button" }, "\u062D\u0641\u0638 \u0627\u0644\u0639\u0631\u0636");
    save.addEventListener("click", async () => {
      if (lines.length === 0) {
        errorLine.textContent = "\u0623\u0636\u0641 \u0633\u0637\u0631 \u0648\u0627\u062D\u062F \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644";
        errorLine.hidden = false;
        return;
      }
      const id = ctx.store.createQuote({
        customerId: customerSelect.value,
        lines: lines.map((l) => ({ itemId: l.itemId, qty: l.qty, unitPrice: l.unitPrice }))
      });
      await ctx.store.persist();
      sheet.close();
      ctx.openQuote(id);
    });
    const form = h(
      "form",
      {},
      field({ label: "\u0627\u0644\u0639\u0645\u064A\u0644", input: customerSelect }),
      field({ label: "\u0627\u0644\u0645\u0646\u062A\u062C", input: itemSelect }),
      field({ label: "\u0627\u0644\u0643\u0645\u064A\u0629", input: qtyInput }),
      field({ label: "\u0633\u0639\u0631 \u0627\u0644\u0648\u062D\u062F\u0629", input: priceInput }),
      addLine,
      linesBox,
      totalLine,
      errorLine
    );
    const sheet = openSheet({ title: "\u0639\u0631\u0636 \u0633\u0639\u0631 \u062C\u062F\u064A\u062F", body: form, footer: h("div", {}, save) });
  }
  function renderQuote(ctx, quoteId) {
    const quote = ctx.store.quoteRow(quoteId);
    if (!quote) {
      window.location.hash = "#/sales";
      return h("div", {});
    }
    const lines = ctx.store.quoteLines(quoteId);
    const wrapper = h("section", {});
    wrapper.append(
      h(
        "div",
        { class: "card" },
        h("h3", {}, quote.doc_no),
        h(
          "div",
          { class: "kv" },
          h("div", {}, h("dt", {}, "\u0627\u0644\u0639\u0645\u064A\u0644"), h("dd", {}, quote.customer_name)),
          h("div", {}, h("dt", {}, "\u0627\u0644\u062D\u0627\u0644\u0629"), h("dd", {}, QUOTE_STATUS[quote.status] ?? quote.status)),
          h("div", {}, h("dt", {}, "\u0627\u0644\u062A\u0627\u0631\u064A\u062E"), h("dd", {}, formatDate(quote.quote_date))),
          h("div", {}, h("dt", {}, "\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A"), h("dd", {}, money(quote.total)))
        )
      )
    );
    const linesCard = h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u0633\u0637\u0648\u0631"));
    const kv = h("div", { class: "kv" });
    for (const line2 of lines) kv.append(h("div", {}, h("dt", {}, line2.name_ar), h("dd", {}, `${qty(line2.qty)} \xD7 ${money(line2.unit_price)}`)));
    linesCard.append(kv);
    wrapper.append(linesCard);
    if (quote.status === "draft") {
      const actions = h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629"));
      const make = h("button", { class: "btn btn-block", type: "button" }, "\u0641\u0627\u062A\u0648\u0631\u0629 \u0645\u0646 \u0627\u0644\u0639\u0631\u0636");
      make.addEventListener("click", async () => {
        try {
          const result = postSale(ctx.store, {
            customerId: quote.customer_id,
            shiftId: null,
            lines: lines.map((line2) => ({ itemId: line2.item_id, qty: line2.qty, unitPrice: line2.unit_price }))
          });
          ctx.store.setQuoteStatus(quoteId, "converted");
          await ctx.store.persist();
          ctx.refresh();
          toast(`\u0641\u0627\u062A\u0648\u0631\u0629 ${result.docNo} \u0627\u062A\u0633\u062C\u0644\u062A`);
        } catch (error) {
          toast(errorText(error), true);
        }
      });
      actions.append(h("p", { class: "muted" }, "\u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629 \u0628\u062A\u062E\u0635\u0645 \u0627\u0644\u0645\u062E\u0632\u0648\u0646 \u0648\u0628\u062A\u0633\u062C\u0644 \u0642\u064A\u062F \u0645\u062A\u0648\u0627\u0632\u0646."), make);
      wrapper.append(actions);
    }
    return wrapper;
  }
  function renderCashier(ctx) {
    const shift2 = ctx.store.currentShift();
    const wrapper = h("section", {});
    if (!shift2) {
      const card = h("div", { class: "card" }, h("h3", {}, "\u0641\u062A\u062D \u0648\u0631\u062F\u064A\u0629"));
      const cashInput = textInput({ placeholder: "0", inputmode: "decimal" });
      const openButton = h("button", { class: "btn btn-block", type: "button" }, "\u0627\u0641\u062A\u062D \u0627\u0644\u0648\u0631\u062F\u064A\u0629");
      openButton.addEventListener("click", async () => {
        const value = (cashInput.value || "0").trim() || "0";
        if (!/^\d+(\.\d+)?$/.test(value)) {
          toast("\u0627\u0644\u0646\u0642\u062F\u064A\u0629 \u0627\u0644\u0627\u0641\u062A\u062A\u0627\u062D\u064A\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645", true);
          return;
        }
        try {
          ctx.store.openShift(Number(value).toFixed(4));
          await ctx.store.persist();
          ctx.refresh();
          toast("\u0627\u0644\u0648\u0631\u062F\u064A\u0629 \u0627\u062A\u0641\u062A\u062D\u062A");
        } catch (error) {
          toast(errorText(error), true);
        }
      });
      card.append(field({ label: "\u0627\u0644\u0646\u0642\u062F\u064A\u0629 \u0627\u0644\u0627\u0641\u062A\u062A\u0627\u062D\u064A\u0629", input: cashInput }), openButton);
      wrapper.append(card);
    } else {
      const sales = ctx.store.shiftSales(shift2.id);
      const card = h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u0648\u0631\u062F\u064A\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629"));
      card.append(
        h(
          "div",
          { class: "kv" },
          h("div", {}, h("dt", {}, "\u0627\u062A\u0641\u062A\u062D\u062A"), h("dd", {}, formatDateTime(shift2.opened_at))),
          h("div", {}, h("dt", {}, "\u0646\u0642\u062F\u064A\u0629 \u0627\u0641\u062A\u062A\u0627\u062D\u064A\u0629"), h("dd", {}, money(shift2.opening_cash))),
          h("div", {}, h("dt", {}, "\u0645\u0628\u064A\u0639\u0627\u062A \u0627\u0644\u0648\u0631\u062F\u064A\u0629"), h("dd", {}, money(sales))),
          h("div", {}, h("dt", {}, "\u0627\u0644\u0645\u062A\u0648\u0642\u0639 \u0641\u064A \u0627\u0644\u062F\u0631\u062C"), h("dd", {}, money((Number(shift2.opening_cash) + Number(sales)).toFixed(4))))
        )
      );
      wrapper.append(card);
      const sellCard = h("div", { class: "card" }, h("h3", {}, "\u0628\u064A\u0639 \u0646\u0642\u062F\u064A"));
      const products = ctx.store.listFinishedProducts();
      if (products.length === 0) {
        sellCard.append(h("p", { class: "muted" }, "\u0645\u062D\u062A\u0627\u062C \u0645\u0646\u062A\u062C \u0646\u0647\u0627\u0626\u064A \u0641\u064A \u0627\u0644\u0645\u062E\u0632\u0646 \u0627\u0644\u0623\u0648\u0644."));
      } else {
        const itemSelect = select({ value: products[0].id, items: products.map((p) => ({ value: p.id, label: `${p.name_ar} (${qty(ctx.store.balanceOf(p.id))})` })) });
        const qtyInput = textInput({ placeholder: "1", inputmode: "decimal" });
        const priceInput = textInput({ placeholder: "25", inputmode: "decimal" });
        const sell = h("button", { class: "btn btn-block", type: "button" }, "\u0627\u062D\u0633\u0628 \u0648\u0628\u064A\u0639");
        sell.addEventListener("click", async () => {
          const amount = (qtyInput.value || "").trim();
          const price = (priceInput.value || "").trim();
          if (!/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) {
            toast("\u0627\u0644\u0643\u0645\u064A\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631", true);
            return;
          }
          if (!/^\d+(\.\d+)?$/.test(price) || Number(price) <= 0) {
            toast("\u0627\u0644\u0633\u0639\u0631 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0631\u0642\u0645 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631", true);
            return;
          }
          try {
            const result = postSale(ctx.store, {
              customerId: null,
              shiftId: shift2.id,
              lines: [{ itemId: itemSelect.value, qty: amount, unitPrice: price }]
            });
            await ctx.store.persist();
            ctx.refresh();
            toast(`\u0641\u0627\u062A\u0648\u0631\u0629 ${result.docNo} \u0628\u0640 ${money(result.total)}`);
          } catch (error) {
            toast(errorText(error), true);
          }
        });
        sellCard.append(
          field({ label: "\u0627\u0644\u0645\u0646\u062A\u062C", input: itemSelect }),
          field({ label: "\u0627\u0644\u0643\u0645\u064A\u0629", input: qtyInput }),
          field({ label: "\u0627\u0644\u0633\u0639\u0631", input: priceInput }),
          sell
        );
      }
      wrapper.append(sellCard);
      const closeCard = h("div", { class: "card" }, h("h3", {}, "\u0625\u0642\u0641\u0627\u0644 \u0627\u0644\u0648\u0631\u062F\u064A\u0629"));
      const countedInput = textInput({ placeholder: "0", inputmode: "decimal" });
      const close = h("button", { class: "btn btn-block", type: "button" }, "\u0627\u0642\u0641\u0644 \u0628\u062C\u0631\u062F \u0627\u0644\u0646\u0642\u062F\u064A\u0629");
      close.addEventListener("click", async () => {
        const value = (countedInput.value || "").trim();
        if (!/^\d+(\.\d+)?$/.test(value)) {
          toast("\u0627\u0644\u0646\u0642\u062F\u064A\u0629 \u0627\u0644\u0645\u062C\u0631\u0648\u062F\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645", true);
          return;
        }
        const result = ctx.store.closeShift({ shiftId: shift2.id, countedCash: Number(value).toFixed(4) });
        await ctx.store.persist();
        ctx.refresh();
        toast(`\u0627\u0644\u0648\u0631\u062F\u064A\u0629 \u0627\u062A\u0642\u0641\u0644\u062A\u060C \u0627\u0644\u0641\u0631\u0642 ${money(result.difference)}`);
      });
      closeCard.append(field({ label: "\u0627\u0644\u0646\u0642\u062F\u064A\u0629 \u0627\u0644\u0645\u062C\u0631\u0648\u062F\u0629", input: countedInput }), close);
      wrapper.append(closeCard);
    }
    const history = ctx.store.shiftList();
    if (history.length > 0) {
      const card = h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u0648\u0631\u062F\u064A\u0627\u062A"));
      const kv = h("div", { class: "kv" });
      for (const row2 of history) {
        kv.append(
          h(
            "div",
            {},
            h("dt", {}, `${formatDateTime(row2.opened_at)} \xB7 ${row2.status === "open" ? "\u0645\u0641\u062A\u0648\u062D\u0629" : "\u0645\u0642\u0641\u0648\u0644\u0629"}`),
            h("dd", {}, row2.status === "open" ? "\u2014" : `\u0645\u062A\u0648\u0642\u0639 ${money(row2.expected_cash ?? "0")} \xB7 \u0645\u062C\u0631\u0648\u062F ${money(row2.counted_cash ?? "0")} \xB7 \u0641\u0631\u0642 ${money(row2.difference ?? "0")}`)
          )
        );
      }
      card.append(kv);
      wrapper.append(card);
    }
    if (!shift2 && history.length === 0) {
      wrapper.append(emptyState({ title: "\u0645\u0641\u064A\u0634 \u0648\u0631\u062F\u064A\u0627\u062A", message: "\u0627\u0641\u062A\u062D \u0648\u0631\u062F\u064A\u0629 \u0628\u0627\u0644\u0646\u0642\u062F\u064A\u0629 \u0627\u0644\u0627\u0641\u062A\u062A\u0627\u062D\u064A\u0629 \u0639\u0634\u0627\u0646 \u062A\u0628\u062F\u0623 \u062A\u0628\u064A\u0639." }));
    }
    return wrapper;
  }
  async function postReturn(store2, input) {
    const formula = store2.formulaForProduct(input.itemId);
    if (!formula) throw new Error("\u0627\u0644\u0645\u0646\u062A\u062C \u0645\u0634 \u0645\u0631\u0628\u0648\u0637 \u0628\u062A\u0631\u0643\u064A\u0628\u0629");
    const unitCost = store2.productCostPerKg(formula.formula.id);
    const total = (Number(input.qty) * Number(input.unitPrice)).toFixed(4);
    const cogs = costOfSales(input.qty, unitCost);
    const docNo = store2.nextReturnNo();
    const entry = buildEntry({
      opId: `sales-return:${docNo}`,
      docNo,
      entryDate: today(),
      sourceDocType: "sales_return",
      sourceDocId: docNo,
      description: "\u0642\u064A\u062F \u0645\u0631\u062A\u062C\u0639 \u0628\u064A\u0639",
      lines: [
        { accountId: "4101", debit: total, credit: "0.0000", partyId: null, costCenterId: null, memo: "\u0645\u0631\u062A\u062C\u0639 \u0645\u0628\u064A\u0639\u0627\u062A" },
        { accountId: "1101", debit: "0.0000", credit: total, partyId: input.customerId, costCenterId: null, memo: "\u0645\u0631\u062A\u062C\u0639 \u0639\u0645\u0644\u0627\u0621" },
        { accountId: "1301", debit: cogs, credit: "0.0000", partyId: null, costCenterId: null, memo: "\u0645\u062E\u0632\u0648\u0646 \u0631\u062C\u0639" },
        { accountId: "5101", debit: "0.0000", credit: cogs, partyId: null, costCenterId: null, memo: "\u0639\u0643\u0633 \u062A\u0643\u0644\u0641\u0629 \u0645\u0628\u064A\u0639\u0627\u062A" }
      ]
    });
    store2.createSalesReturn({
      invoiceId: input.invoiceId,
      customerId: input.customerId,
      itemId: input.itemId,
      qty: input.qty,
      unitPrice: input.unitPrice,
      unitCost,
      total,
      cogs,
      entry
    });
    store2.moProduce({
      docId: `return ${docNo}`,
      itemId: input.itemId,
      qty: input.qty,
      unitCost,
      opId: `sales-return-in:${docNo}`
    });
    return docNo;
  }
  function openReturnSheet(ctx) {
    const customers = ctx.store.listCustomers();
    const products = ctx.store.listFinishedProducts();
    if (customers.length === 0 || products.length === 0) {
      openSheet({ title: "\u0645\u0631\u062A\u062C\u0639", body: h("p", { class: "muted" }, "\u0645\u062D\u062A\u0627\u062C \u0639\u0645\u064A\u0644 \u0648\u0645\u0646\u062A\u062C \u0646\u0647\u0627\u0626\u064A \u0627\u0644\u0623\u0648\u0644.") });
      return;
    }
    const customerSelect = select({ value: customers[0].id, items: customers.map((c) => ({ value: c.id, label: `${c.code} \xB7 ${c.name_ar}` })) });
    const itemSelect = select({ value: products[0].id, items: products.map((p) => ({ value: p.id, label: p.name_ar })) });
    const qtyInput = textInput({ placeholder: "1", inputmode: "decimal" });
    const priceInput = textInput({ placeholder: "30", inputmode: "decimal" });
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    const save = h("button", { class: "btn btn-block", type: "button" }, "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0645\u0631\u062A\u062C\u0639");
    save.addEventListener("click", async () => {
      errorLine.hidden = true;
      const amount = (qtyInput.value || "").trim();
      const price = (priceInput.value || "").trim();
      if (!/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) {
        errorLine.textContent = "\u0627\u0644\u0643\u0645\u064A\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631";
        errorLine.hidden = false;
        return;
      }
      if (!/^\d+(\.\d+)?$/.test(price) || Number(price) <= 0) {
        errorLine.textContent = "\u0627\u0644\u0633\u0639\u0631 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0631\u0642\u0645 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631";
        errorLine.hidden = false;
        return;
      }
      try {
        const docNo = await postReturn(ctx.store, {
          invoiceId: null,
          customerId: customerSelect.value,
          itemId: itemSelect.value,
          qty: amount,
          unitPrice: price
        });
        await ctx.store.persist();
        sheet.close();
        ctx.refresh();
        toast(`\u0645\u0631\u062A\u062C\u0639 ${docNo} \u0627\u062A\u0633\u062C\u0644`);
      } catch (error) {
        errorLine.textContent = errorText(error);
        errorLine.hidden = false;
      }
    });
    const form = h(
      "form",
      {},
      field({ label: "\u0627\u0644\u0639\u0645\u064A\u0644", input: customerSelect }),
      field({ label: "\u0627\u0644\u0645\u0646\u062A\u062C", input: itemSelect }),
      field({ label: "\u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u0631\u062A\u062C\u0639\u0629", input: qtyInput }),
      field({ label: "\u0633\u0639\u0631 \u0627\u0644\u0648\u062D\u062F\u0629", input: priceInput }),
      errorLine
    );
    const sheet = openSheet({ title: "\u0645\u0631\u062A\u062C\u0639 \u0628\u064A\u0639", body: form, footer: h("div", {}, save) });
  }

  // src/accounting.ts
  var CHART = [
    { code: "1101", name_ar: "\u0639\u0645\u0644\u0627\u0621", type: "asset" },
    { code: "1301", name_ar: "\u0645\u062E\u0632\u0648\u0646 \u0645\u0646\u062A\u062C \u062A\u0627\u0645", type: "asset" },
    { code: "1304", name_ar: "\u0645\u062E\u0632\u0648\u0646 \u062E\u0627\u0645\u0627\u062A", type: "asset" },
    { code: "1401", name_ar: "\u0636\u0631\u064A\u0628\u0629 \u0645\u0634\u062A\u0631\u064A\u0627\u062A", type: "asset" },
    { code: "2101", name_ar: "\u0645\u0648\u0631\u062F\u0648\u0646", type: "liability" },
    { code: "3201", name_ar: "\u0623\u0631\u0628\u0627\u062D \u0645\u062D\u062A\u062C\u0632\u0629", type: "equity" },
    { code: "4101", name_ar: "\u0625\u064A\u0631\u0627\u062F\u0627\u062A \u0645\u0628\u064A\u0639\u0627\u062A", type: "revenue" },
    { code: "5101", name_ar: "\u062A\u0643\u0644\u0641\u0629 \u0645\u0628\u064A\u0639\u0627\u062A", type: "expense" },
    { code: "5901", name_ar: "\u0641\u0631\u0648\u0642 \u062A\u0642\u0631\u064A\u0628", type: "expense" }
  ];
  var TYPE_LABEL = {
    asset: "\u0623\u0635\u0648\u0644",
    liability: "\u0627\u0644\u062A\u0632\u0627\u0645\u0627\u062A",
    equity: "\u062D\u0642\u0648\u0642 \u0645\u0644\u0643\u064A\u0629",
    revenue: "\u0625\u064A\u0631\u0627\u062F\u0627\u062A",
    expense: "\u0645\u0635\u0631\u0648\u0641\u0627\u062A"
  };
  function toMinor(value) {
    return Math.round(Number(value ?? "0") * 1e4);
  }
  function fromMinor(value) {
    return (value / 1e4).toFixed(4);
  }
  function totalsByAccount(store2, from, to, opts = {}) {
    const map = /* @__PURE__ */ new Map();
    for (const line2 of store2.ledgerLines(from, to)) {
      if (opts.excludeClosing && line2.source_doc_type === "period_closing") continue;
      const current = map.get(line2.account_id) ?? { debit: 0, credit: 0, balance: 0 };
      current.debit += toMinor(line2.debit);
      current.credit += toMinor(line2.credit);
      current.balance = current.debit - current.credit;
      map.set(line2.account_id, current);
    }
    return map;
  }
  var periodFrom = "";
  var periodTo = "";
  function defaultPeriod() {
    const now = /* @__PURE__ */ new Date();
    return { from: periodFrom || `${now.toISOString().slice(0, 7)}-01`, to: periodTo || now.toISOString().slice(0, 10) };
  }
  function periodBar(ctx) {
    const { from, to } = defaultPeriod();
    const fromInput = textInput({ value: formatDate(from), placeholder: "\u064A\u0648\u0645/\u0634\u0647\u0631/\u0633\u0646\u0629" });
    const toInput = textInput({ value: formatDate(to), placeholder: "\u064A\u0648\u0645/\u0634\u0647\u0631/\u0633\u0646\u0629" });
    const apply = h("button", { class: "btn btn-ghost btn-block", type: "button" }, "\u0637\u0628\u0651\u0642 \u0627\u0644\u0641\u062A\u0631\u0629");
    apply.addEventListener("click", () => {
      const parsedFrom = parseDate(fromInput.value);
      const parsedTo = parseDate(toInput.value);
      if (!parsedFrom || !parsedTo) {
        window.alert("\u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0628\u0627\u0644\u0634\u0643\u0644 \u064A\u0648\u0645/\u0634\u0647\u0631/\u0633\u0646\u0629\u060C \u0645\u062B\u0627\u0644 05/12/2026");
        return;
      }
      periodFrom = parsedFrom;
      periodTo = parsedTo;
      ctx.refresh();
    });
    return h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u0641\u062A\u0631\u0629"), field({ label: "\u0645\u0646", input: fromInput }), field({ label: "\u0625\u0644\u0649", input: toInput }), apply);
  }
  function renderAccounting(ctx) {
    const { from, to } = defaultPeriod();
    const totals = totalsByAccount(ctx.store, from, to, { excludeClosing: true });
    const wrapper = h("section", {});
    wrapper.append(periodBar(ctx));
    const hub = h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631"));
    const links = [
      { label: "\u062F\u0644\u064A\u0644 \u0627\u0644\u062D\u0633\u0627\u0628\u0627\u062A \u0648\u0627\u0644\u0623\u0631\u0635\u062F\u0629", hash: "#/accounting/accounts" },
      { label: "\u0645\u064A\u0632\u0627\u0646 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629", hash: "#/accounting/trial" },
      { label: "\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u062F\u062E\u0644", hash: "#/accounting/income" },
      { label: "\u0627\u0644\u0645\u064A\u0632\u0627\u0646\u064A\u0629 \u0627\u0644\u0639\u0645\u0648\u0645\u064A\u0629", hash: "#/accounting/balance" },
      { label: "\u0645\u0631\u0627\u0643\u0632 \u0627\u0644\u062A\u0643\u0644\u0641\u0629", hash: "#/accounting/centers" },
      { label: "\u0625\u0642\u0641\u0627\u0644 \u0627\u0644\u0641\u062A\u0631\u0629", hash: "#/accounting/closing" }
    ];
    for (const link of links) {
      const button = h("button", { class: "btn btn-block", type: "button", style: "margin-bottom:8px" }, link.label);
      button.addEventListener("click", () => ctx.navigate(link.hash));
      hub.append(button);
    }
    wrapper.append(hub);
    const revenue = CHART.filter((a) => a.type === "revenue").reduce((sum, a) => sum + (totals.get(a.code)?.balance ?? 0), 0);
    const expense = CHART.filter((a) => a.type === "expense").reduce((sum, a) => sum + (totals.get(a.code)?.balance ?? 0), 0);
    const quick = h("div", { class: "card" }, h("h3", {}, "\u0645\u0644\u062E\u0635 \u0627\u0644\u0641\u062A\u0631\u0629"));
    quick.append(
      h(
        "div",
        { class: "kv" },
        h("div", {}, h("dt", {}, "\u0625\u064A\u0631\u0627\u062F\u0627\u062A"), h("dd", {}, money(fromMinor(-revenue)))),
        h("div", {}, h("dt", {}, "\u0645\u0635\u0631\u0648\u0641\u0627\u062A"), h("dd", {}, money(fromMinor(expense)))),
        h("div", {}, h("dt", {}, "\u0635\u0627\u0641\u064A \u0627\u0644\u0631\u0628\u062D"), h("dd", {}, money(fromMinor(-revenue - expense))))
      )
    );
    wrapper.append(quick);
    return wrapper;
  }
  function renderAccounts(ctx) {
    const { from, to } = defaultPeriod();
    const totals = totalsByAccount(ctx.store, from, to);
    const wrapper = h("section", {});
    wrapper.append(periodBar(ctx));
    const card = h("div", { class: "card" }, h("h3", {}, "\u062F\u0644\u064A\u0644 \u0627\u0644\u062D\u0633\u0627\u0628\u0627\u062A"));
    const kv = h("div", { class: "kv" });
    for (const account of CHART) {
      const row2 = totals.get(account.code) ?? { debit: 0, credit: 0, balance: 0 };
      const side = account.type === "revenue" || account.type === "liability" || account.type === "equity" ? fromMinor(-row2.balance) : fromMinor(row2.balance);
      kv.append(h("div", {}, h("dt", {}, `${account.name_ar} \xB7 ${account.code}`), h("dd", {}, `${money(side)} \xB7 ${TYPE_LABEL[account.type]}`)));
    }
    card.append(kv);
    wrapper.append(card);
    return wrapper;
  }
  function renderTrial(ctx) {
    const { from, to } = defaultPeriod();
    const totals = totalsByAccount(ctx.store, from, to);
    const wrapper = h("section", {});
    wrapper.append(periodBar(ctx));
    const card = h("div", { class: "card" }, h("h3", {}, "\u0645\u064A\u0632\u0627\u0646 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629"));
    const kv = h("div", { class: "kv" });
    let debit = 0;
    let credit = 0;
    for (const account of CHART) {
      const row2 = totals.get(account.code);
      if (!row2 || row2.debit === 0 && row2.credit === 0) continue;
      debit += row2.debit;
      credit += row2.credit;
      kv.append(h("div", {}, h("dt", {}, `${account.name_ar} \xB7 ${account.code}`), h("dd", {}, `\u0645\u062F\u064A\u0646 ${money(fromMinor(row2.debit))} \xB7 \u062F\u0627\u0626\u0646 ${money(fromMinor(row2.credit))}`)));
    }
    card.append(kv);
    const balanced = debit === credit;
    card.append(
      h(
        "div",
        { class: balanced ? "total-bar good" : "total-bar bad", style: "margin-top:12px" },
        h("span", {}, balanced ? "\u0627\u0644\u0645\u064A\u0632\u0627\u0646 \u0645\u062A\u0648\u0627\u0632\u0646" : "\u0627\u0644\u0645\u064A\u0632\u0627\u0646 \u0645\u0634 \u0645\u062A\u0648\u0627\u0632\u0646"),
        h("span", {}, `${money(fromMinor(debit))} = ${money(fromMinor(credit))}`)
      )
    );
    wrapper.append(card);
    return wrapper;
  }
  function renderIncome(ctx) {
    const { from, to } = defaultPeriod();
    const totals = totalsByAccount(ctx.store, from, to, { excludeClosing: true });
    const wrapper = h("section", {});
    wrapper.append(periodBar(ctx));
    const card = h("div", { class: "card" }, h("h3", {}, "\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u062F\u062E\u0644"));
    const kv = h("div", { class: "kv" });
    let revenue = 0;
    let expense = 0;
    for (const account of CHART) {
      const row2 = totals.get(account.code);
      if (!row2) continue;
      if (account.type === "revenue") {
        const value = -row2.balance;
        if (value === 0) continue;
        revenue += value;
        kv.append(h("div", {}, h("dt", {}, account.name_ar), h("dd", {}, money(fromMinor(value)))));
      }
    }
    for (const account of CHART) {
      const row2 = totals.get(account.code);
      if (!row2) continue;
      if (account.type === "expense") {
        const value = row2.balance;
        if (value === 0) continue;
        expense += value;
        kv.append(h("div", {}, h("dt", {}, account.name_ar), h("dd", {}, money(fromMinor(value)))));
      }
    }
    card.append(kv);
    card.append(h("div", { class: "total-bar good", style: "margin-top:12px" }, h("span", {}, "\u0635\u0627\u0641\u064A \u0627\u0644\u0631\u0628\u062D"), h("span", {}, money(fromMinor(revenue - expense)))));
    wrapper.append(card);
    return wrapper;
  }
  function renderBalanceSheet(ctx) {
    const { from, to } = defaultPeriod();
    const totals = totalsByAccount(ctx.store, from, to);
    const wrapper = h("section", {});
    wrapper.append(periodBar(ctx));
    let assets = 0;
    let liabilities = 0;
    let equity = 0;
    let profit = 0;
    const card = h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u0645\u064A\u0632\u0627\u0646\u064A\u0629 \u0627\u0644\u0639\u0645\u0648\u0645\u064A\u0629"));
    const kv = h("div", { class: "kv" });
    for (const account of CHART) {
      const row2 = totals.get(account.code);
      if (!row2) continue;
      if (account.type === "asset") {
        assets += row2.balance;
        kv.append(h("div", {}, h("dt", {}, `${account.name_ar} \xB7 \u0623\u0635\u0644`), h("dd", {}, money(fromMinor(row2.balance)))));
      } else if (account.type === "liability") {
        liabilities += -row2.balance;
        kv.append(h("div", {}, h("dt", {}, `${account.name_ar} \xB7 \u0627\u0644\u062A\u0632\u0627\u0645`), h("dd", {}, money(fromMinor(-row2.balance)))));
      } else if (account.type === "equity") {
        equity += -row2.balance;
        kv.append(h("div", {}, h("dt", {}, `${account.name_ar} \xB7 \u062D\u0642\u0648\u0642`), h("dd", {}, money(fromMinor(-row2.balance)))));
      } else if (account.type === "revenue") {
        profit += -row2.balance;
      } else if (account.type === "expense") {
        profit -= row2.balance;
      }
    }
    kv.append(h("div", {}, h("dt", {}, "\u0635\u0627\u0641\u064A \u0631\u0628\u062D \u0627\u0644\u0641\u062A\u0631\u0629"), h("dd", {}, money(fromMinor(profit)))));
    card.append(kv);
    const right = liabilities + equity + profit;
    const balanced = assets === right;
    card.append(
      h(
        "div",
        { class: balanced ? "total-bar good" : "total-bar bad", style: "margin-top:12px" },
        h("span", {}, balanced ? "\u0627\u0644\u0645\u064A\u0632\u0627\u0646\u064A\u0629 \u0645\u062A\u0648\u0627\u0632\u0646\u0629" : "\u0627\u0644\u0645\u064A\u0632\u0627\u0646\u064A\u0629 \u0645\u0634 \u0645\u062A\u0648\u0627\u0632\u0646\u0629"),
        h("span", {}, `${money(fromMinor(assets))} = ${money(fromMinor(right))}`)
      )
    );
    wrapper.append(card);
    return wrapper;
  }
  function renderCenters(ctx) {
    const { from, to } = defaultPeriod();
    const wrapper = h("section", {});
    wrapper.append(periodBar(ctx));
    const lines = ctx.store.ledgerLines(from, to).filter((line2) => line2.source_doc_type !== "period_closing");
    const byCenter = /* @__PURE__ */ new Map();
    let unassigned = 0;
    for (const line2 of lines) {
      const amount = toMinor(line2.debit) - toMinor(line2.credit);
      if (!line2.cost_center_id) {
        unassigned += amount;
        continue;
      }
      byCenter.set(line2.cost_center_id, (byCenter.get(line2.cost_center_id) ?? 0) + amount);
    }
    const card = h("div", { class: "card" }, h("h3", {}, "\u0645\u0631\u0627\u0643\u0632 \u0627\u0644\u062A\u0643\u0644\u0641\u0629"));
    const kv = h("div", { class: "kv" });
    for (const centre of ctx.store.costCenters()) {
      kv.append(h("div", {}, h("dt", {}, `${centre.name_ar} \xB7 ${centre.code}`), h("dd", {}, money(fromMinor(byCenter.get(centre.id) ?? 0)))));
    }
    kv.append(h("div", {}, h("dt", {}, "\u0645\u0646 \u063A\u064A\u0631 \u0645\u0631\u0643\u0632"), h("dd", {}, money(fromMinor(unassigned)))));
    card.append(kv);
    card.append(h("p", { class: "muted" }, "\u0627\u0644\u0645\u0631\u0643\u0632 \u0628\u064A\u062A\u062D\u062F\u062F \u0648\u0642\u062A \u0627\u0644\u0628\u064A\u0639 \u0645\u0646 \u0627\u0644\u0643\u0627\u0634\u064A\u0631."));
    wrapper.append(card);
    return wrapper;
  }
  function renderClosing(ctx) {
    const wrapper = h("section", {});
    const closedRows = ctx.store.closedPeriods();
    const closed = closedRows.map((row2) => row2.period);
    const card = h("div", { class: "card" }, h("h3", {}, "\u0625\u0642\u0641\u0627\u0644 \u0627\u0644\u0641\u062A\u0631\u0629"));
    const monthInput = textInput({ value: (/* @__PURE__ */ new Date()).toISOString().slice(0, 7), placeholder: "2026-12" });
    const closeButton = h("button", { class: "btn btn-block", type: "button" }, "\u0627\u0642\u0641\u0644 \u0627\u0644\u0641\u062A\u0631\u0629");
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    closeButton.addEventListener("click", async () => {
      errorLine.hidden = true;
      const period = (monthInput.value || "").trim();
      if (!/^\d{4}-\d{2}$/.test(period)) {
        errorLine.textContent = "\u0627\u0643\u062A\u0628 \u0627\u0644\u0634\u0647\u0631 \u0628\u0627\u0644\u0634\u0643\u0644 2026-12";
        errorLine.hidden = false;
        return;
      }
      if (closed.includes(period)) {
        errorLine.textContent = "\u0627\u0644\u0641\u062A\u0631\u0629 \u062F\u064A \u0645\u0642\u0641\u0648\u0644\u0629 \u0628\u0627\u0644\u0641\u0639\u0644";
        errorLine.hidden = false;
        return;
      }
      try {
        const totals = totalsByAccount(ctx.store, `${period}-01`, `${period}-31`);
        const lines = [];
        let net = 0;
        for (const account of CHART) {
          const row2 = totals.get(account.code);
          if (!row2) continue;
          if (account.type === "revenue" && row2.balance !== 0) {
            const amount = -row2.balance;
            lines.push({
              accountId: account.code,
              debit: amount > 0 ? fromMinor(amount) : "0.0000",
              credit: amount > 0 ? "0.0000" : fromMinor(-amount),
              partyId: null,
              costCenterId: null,
              memo: "\u0625\u0642\u0641\u0627\u0644 \u0625\u064A\u0631\u0627\u062F\u0627\u062A"
            });
            net += row2.balance;
          }
          if (account.type === "expense" && row2.balance !== 0) {
            const amount = row2.balance;
            lines.push({
              accountId: account.code,
              debit: amount > 0 ? "0.0000" : fromMinor(-amount),
              credit: amount > 0 ? fromMinor(amount) : "0.0000",
              partyId: null,
              costCenterId: null,
              memo: "\u0625\u0642\u0641\u0627\u0644 \u0645\u0635\u0631\u0648\u0641\u0627\u062A"
            });
            net += row2.balance;
          }
        }
        if (lines.length === 0) {
          errorLine.textContent = "\u0645\u0641\u064A\u0634 \u0625\u064A\u0631\u0627\u062F\u0627\u062A \u0623\u0648 \u0645\u0635\u0631\u0648\u0641\u0627\u062A \u0641\u064A \u0627\u0644\u0641\u062A\u0631\u0629 \u062F\u064A";
          errorLine.hidden = false;
          return;
        }
        if (net < 0) {
          lines.push({ accountId: "3201", debit: "0.0000", credit: fromMinor(-net), partyId: null, costCenterId: null, memo: "\u0635\u0627\u0641\u064A \u0631\u0628\u062D \u0627\u0644\u0641\u062A\u0631\u0629" });
        } else if (net > 0) {
          lines.push({ accountId: "3201", debit: fromMinor(net), credit: "0.0000", partyId: null, costCenterId: null, memo: "\u0635\u0627\u0641\u064A \u062E\u0633\u0627\u0631\u0629 \u0627\u0644\u0641\u062A\u0631\u0629" });
        }
        const [year, month] = period.split("-").map((part) => Number(part));
        const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
        const today2 = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
        const monthEnd = `${period}-${String(lastDay).padStart(2, "0")}`;
        const entry = buildEntry({
          opId: `period-close:${period}`,
          docNo: `CLOSE-${period}`,
          entryDate: monthEnd <= today2 ? monthEnd : today2,
          sourceDocType: "period_closing",
          sourceDocId: period,
          description: `\u0625\u0642\u0641\u0627\u0644 \u0641\u062A\u0631\u0629 ${period}`,
          lines
        });
        const entryId = ctx.store.postEntry(entry);
        ctx.store.recordPeriodClosing(period, entryId);
        await ctx.store.persist();
        ctx.refresh();
        toast(`\u0627\u0644\u0641\u062A\u0631\u0629 ${period} \u0627\u062A\u0642\u0641\u0644\u062A`);
      } catch (error) {
        errorLine.textContent = errorText(error);
        errorLine.hidden = false;
      }
    });
    card.append(field({ label: "\u0627\u0644\u0634\u0647\u0631", input: monthInput, hint: "\u0627\u0644\u0634\u0643\u0644 2026-12" }), closeButton, errorLine);
    wrapper.append(card);
    if (closed.length > 0) {
      const list = h("div", { class: "card" }, h("h3", {}, "\u0627\u0644\u0641\u062A\u0631\u0627\u062A \u0627\u0644\u0645\u0642\u0641\u0648\u0644\u0629"));
      const kv = h("div", { class: "kv" });
      for (const row2 of closedRows) {
        kv.append(h("div", {}, h("dt", {}, formatMonth(row2.period)), h("dd", {}, formatDateTime(row2.closed_at))));
      }
      list.append(kv);
      wrapper.append(list);
    }
    return wrapper;
  }
  function openReversalSheet(ctx, entryId, after) {
    const reasonInput = textInput({ placeholder: "\u0633\u0628\u0628 \u0627\u0644\u0639\u0643\u0633" });
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    const save = h("button", { class: "btn btn-block btn-danger", type: "button" }, "\u0627\u0639\u0643\u0633 \u0627\u0644\u0642\u064A\u062F");
    const form = h(
      "form",
      {},
      field({ label: "\u0627\u0644\u0633\u0628\u0628", input: reasonInput, hint: "\u0645\u0637\u0644\u0648\u0628\u060C \u0648\u0628\u064A\u062A\u0643\u062A\u0628 \u0639\u0644\u0649 \u0642\u064A\u062F \u0627\u0644\u0639\u0643\u0633" }),
      h("p", { class: "muted" }, "\u0627\u0644\u0642\u064A\u062F \u0627\u0644\u0623\u0635\u0644\u064A \u0628\u064A\u0641\u0636\u0644 \u0632\u064A \u0645\u0627 \u0647\u0648\u060C \u0648\u0627\u0644\u0639\u0643\u0633 \u0628\u064A\u062A\u0631\u062D\u0644 \u0628\u0642\u064A\u062F \u062C\u062F\u064A\u062F."),
      errorLine
    );
    save.addEventListener("click", async () => {
      errorLine.hidden = true;
      const reason = (reasonInput.value || "").trim();
      if (reason.length < 3) {
        errorLine.textContent = "\u0627\u0643\u062A\u0628 \u0633\u0628\u0628 \u0627\u0644\u0639\u0643\u0633";
        errorLine.hidden = false;
        return;
      }
      const original = ctx.store.entryRow(entryId);
      if (!original) {
        errorLine.textContent = "\u0627\u0644\u0642\u064A\u062F \u0645\u0634 \u0645\u0648\u062C\u0648\u062F";
        errorLine.hidden = false;
        return;
      }
      const lines = ctx.store.entryLines(entryId);
      try {
        const entry = buildEntry({
          opId: `reversal:${entryId}`,
          docNo: original.doc_no,
          entryDate: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
          sourceDocType: "reversal",
          sourceDocId: entryId,
          description: `\u0639\u0643\u0633 \u0642\u064A\u062F: ${reason}`,
          lines: lines.map((line2) => ({
            accountId: line2.account_id,
            debit: line2.credit,
            credit: line2.debit,
            partyId: null,
            costCenterId: null,
            memo: reason
          }))
        });
        const reversalId = ctx.store.postEntry(entry);
        ctx.store.markEntryReversed(entryId, reversalId);
        await ctx.store.persist();
        sheet.close();
        ctx.refresh();
        after();
        toast("\u0627\u0644\u0642\u064A\u062F \u0627\u062A\u0639\u0643\u0633 \u0628\u0642\u064A\u062F \u062C\u062F\u064A\u062F");
      } catch (error) {
        errorLine.textContent = errorText(error);
        errorLine.hidden = false;
      }
    });
    const sheet = openSheet({ title: "\u0639\u0643\u0633 \u0642\u064A\u062F", body: form, footer: h("div", {}, save) });
  }

  // src/ops.ts
  function newOpId(prefix) {
    const c = globalThis.crypto;
    const tail = c && typeof c.randomUUID === "function" ? c.randomUUID() : String(Date.now());
    return `${prefix}:${tail}`;
  }
  function renderStock(ctx) {
    const balances = ctx.store.balances();
    const wrapper = h("section", {});
    const withStock = balances.filter((row2) => Number(row2.qty) !== 0);
    wrapper.append(
      h(
        "div",
        { class: "section-head" },
        h("h2", {}, "\u0627\u0644\u0623\u0631\u0635\u062F\u0629"),
        h("span", { class: "count-pill" }, `${withStock.length} \u0635\u0646\u0641 \u0644\u0647 \u0631\u0635\u064A\u062F`)
      )
    );
    if (balances.length === 0) {
      wrapper.append(
        emptyState({
          title: "\u0645\u0641\u064A\u0634 \u0623\u0635\u0646\u0627\u0641",
          message: "\u0623\u0636\u0641 \u0645\u0648\u0627\u062F \u062E\u0627\u0645 \u0623\u0648 \u062A\u0631\u0643\u064A\u0628\u0629 \u0627\u0644\u0623\u0648\u0644\u060C \u0648\u0628\u0639\u062F\u0647\u0627 \u0633\u062C\u0651\u0644 \u062D\u0631\u0643\u0629 \u0648\u0627\u0631\u062F.",
          actionLabel: "\u0631\u0648\u062D \u0644\u0644\u0645\u0648\u0627\u062F \u0627\u0644\u062E\u0627\u0645",
          onAction: () => {
            window.location.hash = "#/materials";
          }
        })
      );
      return wrapper;
    }
    const list = h("ul", { class: "list" });
    for (const row2 of balances) {
      const button = h(
        "button",
        { class: "row", type: "button" },
        h("span", { class: "row-avatar" }, row2.item.name_ar.trim().charAt(0)),
        h(
          "span",
          { class: "row-body" },
          h("span", { class: "row-title" }, row2.item.name_ar),
          h(
            "span",
            { class: "row-meta" },
            h("span", { class: "chip chip-muted" }, row2.item.code),
            h("span", {}, `\u0622\u062E\u0631 \u0633\u0639\u0631 ${money(row2.item.last_purchase_price)}`)
          )
        ),
        h("span", { class: "row-end" }, `${qty(row2.qty)} ${unitLabel(row2.item.base_unit_id)}`, h("small", {}, "\u0627\u0644\u0631\u0635\u064A\u062F"))
      );
      button.addEventListener("click", () => openMovementSheet(ctx, row2.item));
      list.append(h("li", {}, button));
    }
    wrapper.append(list);
    const movements = ctx.store.movements().slice(0, 12);
    if (movements.length > 0) {
      const card = h("div", { class: "card", style: "margin-top:14px" }, h("h3", {}, "\u0622\u062E\u0631 \u0627\u0644\u062D\u0631\u0643\u0627\u062A"));
      const kv = h("div", { class: "kv" });
      for (const movement of movements) {
        kv.append(
          h(
            "div",
            {},
            h("dt", {}, `${movement.name_ar} \xB7 ${movement.kind === "in" ? "\u0648\u0627\u0631\u062F" : "\u0645\u0646\u0635\u0631\u0641"} \xB7 ${movement.reason}`),
            h("dd", {}, `${movement.kind === "in" ? "+" : "-"}${qty(movement.qty)} (${qty(movement.qty_after)})`)
          )
        );
      }
      card.append(kv);
      wrapper.append(card);
    }
    return wrapper;
  }
  function openMovementSheet(ctx, item) {
    const kind = { value: "in" };
    const qtyInput = textInput({ placeholder: "100", inputmode: "decimal" });
    const costInput = textInput({ value: item.last_purchase_price, inputmode: "decimal" });
    const reasonInput = textInput({ placeholder: "\u0645\u062B\u0627\u0644: \u0634\u0631\u0627\u0621 \u0645\u0646 \u0627\u0644\u0645\u0648\u0631\u062F" });
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    const seg = h("div", { class: "seg", role: "group", "aria-label": "\u0646\u0648\u0639 \u0627\u0644\u062D\u0631\u0643\u0629" });
    for (const option of [
      { value: "in", label: "\u0648\u0627\u0631\u062F" },
      { value: "out", label: "\u0645\u0646\u0635\u0631\u0641" }
    ]) {
      const button = h("button", { type: "button", "aria-pressed": String(option.value === kind.value) }, option.label);
      button.addEventListener("click", () => {
        kind.value = option.value;
        for (const sibling of Array.from(seg.children)) {
          sibling.setAttribute("aria-pressed", String(sibling === button));
        }
      });
      seg.append(button);
    }
    const saveButton = h("button", { class: "btn btn-block", type: "button" }, "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062D\u0631\u0643\u0629");
    const form = h(
      "form",
      {},
      h("p", { class: "muted" }, `${item.name_ar} \xB7 \u0627\u0644\u0631\u0635\u064A\u062F \u0627\u0644\u062D\u0627\u0644\u064A ${qty(ctx.store.balanceOf(item.id))} ${unitLabel(item.base_unit_id)}`),
      h("div", { class: "field" }, h("span", { class: "field-label" }, "\u0646\u0648\u0639 \u0627\u0644\u062D\u0631\u0643\u0629"), seg),
      field({ label: "\u0627\u0644\u0643\u0645\u064A\u0629", input: qtyInput }),
      field({ label: "\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0648\u062D\u062F\u0629", input: costInput, hint: "\u0628\u062A\u062A\u062D\u0641\u0638 \u0645\u0639 \u0627\u0644\u062D\u0631\u0643\u0629" }),
      field({ label: "\u0627\u0644\u0633\u0628\u0628", input: reasonInput, hint: "\u0645\u0637\u0644\u0648\u0628\u060C \u0648\u0628\u064A\u062A\u0643\u062A\u0628 \u0641\u064A \u062F\u0641\u062A\u0631 \u0627\u0644\u062D\u0631\u0643\u0627\u062A" }),
      errorLine
    );
    saveButton.addEventListener("click", async () => {
      errorLine.hidden = true;
      const amount = normalize(qtyInput.value === "" ? "0" : qtyInput.value, 3);
      if (amount === null || Number(amount) <= 0) {
        errorLine.textContent = "\u0627\u0644\u0643\u0645\u064A\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631";
        errorLine.hidden = false;
        return;
      }
      const cost = normalize(costInput.value === "" ? "0" : costInput.value, 4) ?? "0.0000";
      try {
        ctx.store.applyMovement({
          opId: newOpId("movement"),
          itemId: item.id,
          kind: kind.value,
          qty: amount,
          unitCost: cost,
          reason: reasonInput.value
        });
        await ctx.store.persist();
      } catch (error) {
        errorLine.textContent = errorText(error);
        errorLine.hidden = false;
        return;
      }
      sheet.close();
      ctx.refresh();
      toast(kind.value === "in" ? "\u0627\u0644\u0648\u0627\u0631\u062F \u0627\u062A\u0633\u062C\u0644" : "\u0627\u0644\u0645\u0646\u0635\u0631\u0641 \u0627\u062A\u0633\u062C\u0644");
    });
    const sheet = openSheet({ title: "\u062D\u0631\u0643\u0629 \u0645\u062E\u0632\u0648\u0646", body: form, footer: h("div", {}, saveButton) });
  }
  function renderInvoices(ctx) {
    const invoices = ctx.store.invoices();
    const products = ctx.store.listFinishedProducts();
    const wrapper = h("section", {});
    wrapper.append(
      h(
        "div",
        { class: "section-head" },
        h("h2", {}, "\u0641\u0648\u0627\u062A\u064A\u0631 \u0627\u0644\u0628\u064A\u0639"),
        h("span", { class: "count-pill" }, `${invoices.length} \u0641\u0627\u062A\u0648\u0631\u0629`)
      )
    );
    if (products.length === 0) {
      wrapper.append(
        emptyState({
          title: "\u0645\u0641\u064A\u0634 \u0645\u0646\u062A\u062C \u0646\u0647\u0627\u0626\u064A",
          message: "\u0627\u0644\u0645\u0646\u062A\u062C \u0627\u0644\u0646\u0647\u0627\u0626\u064A \u0628\u064A\u0637\u0644\u0639 \u0645\u0646 \u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0629. \u0627\u0639\u0645\u0644 \u062A\u0631\u0643\u064A\u0628\u0629 \u0627\u0644\u0623\u0648\u0644\u060C \u0648\u0628\u0639\u062F\u0647\u0627 \u0627\u0639\u0645\u0644\u0647 \u0648\u0627\u0631\u062F \u0645\u062E\u0632\u0646 \u0648\u062A\u0628\u064A\u0639\u0647.",
          actionLabel: "\u0631\u0648\u062D \u0644\u0644\u062A\u0631\u0643\u064A\u0628\u0627\u062A",
          onAction: () => {
            window.location.hash = "#/formulas";
          }
        })
      );
      return wrapper;
    }
    if (invoices.length === 0) {
      wrapper.append(
        emptyState({
          title: "\u0645\u0641\u064A\u0634 \u0641\u0648\u0627\u062A\u064A\u0631",
          message: "\u0623\u0648\u0644 \u0641\u0627\u062A\u0648\u0631\u0629 \u0628\u062A\u062E\u0635\u0645 \u0627\u0644\u0645\u062E\u0632\u0648\u0646 \u0648\u062A\u0637\u0644\u0639 \u0642\u064A\u062F \u0645\u062A\u0648\u0627\u0632\u0646 \u062A\u0634\u0648\u0641\u0647 \u0641\u064A \u0634\u0627\u0634\u0629 \u0627\u0644\u0642\u064A\u0648\u062F.",
          actionLabel: "\u0641\u0627\u062A\u0648\u0631\u0629 \u062C\u062F\u064A\u062F\u0629",
          onAction: () => openInvoiceSheet(ctx, products)
        })
      );
      return wrapper;
    }
    const list = h("ul", { class: "list" });
    for (const invoice of invoices) {
      const button = h(
        "button",
        { class: "row", type: "button" },
        h("span", { class: "row-avatar" }, invoice.name_ar.trim().charAt(0)),
        h(
          "span",
          { class: "row-body" },
          h("span", { class: "row-title" }, `${invoice.doc_no} \xB7 ${invoice.name_ar}`),
          h(
            "span",
            { class: "row-meta" },
            h("span", { class: "chip chip-muted" }, `${qty(invoice.qty)} \u0643\u062C\u0645`),
            h("span", {}, `\u062A\u0643\u0644\u0641\u0629 ${money(invoice.cogs)}`)
          )
        ),
        h("span", { class: "row-end" }, money(invoice.total), h("small", {}, "\u062C\u0646\u064A\u0647"))
      );
      button.addEventListener("click", () => ctx.openEntry(invoice.entry_id));
      list.append(h("li", {}, button));
    }
    wrapper.append(list);
    return wrapper;
  }
  function openInvoiceSheet(ctx, products) {
    const productSelect = select({
      value: products[0].id,
      items: products.map((product) => ({
        value: product.id,
        label: `${product.name_ar} (${qty(ctx.store.balanceOf(product.id))} \u0643\u062C\u0645)`
      }))
    });
    const qtyInput = textInput({ placeholder: "10", inputmode: "decimal" });
    const priceInput = textInput({ placeholder: "25.00", inputmode: "decimal" });
    const errorLine = h("p", { class: "field-error" });
    errorLine.hidden = true;
    const saveButton = h("button", { class: "btn btn-block", type: "button" }, "\u062D\u0641\u0638 \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629 \u0648\u0627\u0644\u0642\u064A\u062F");
    const form = h(
      "form",
      {},
      field({ label: "\u0627\u0644\u0645\u0646\u062A\u062C", input: productSelect }),
      field({ label: "\u0627\u0644\u0643\u0645\u064A\u0629 (\u0643\u062C\u0645)", input: qtyInput }),
      field({ label: "\u0633\u0639\u0631 \u0627\u0644\u0643\u064A\u0644\u0648", input: priceInput }),
      h("p", { class: "muted" }, "\u0627\u0644\u062D\u0641\u0638 \u0628\u064A\u062E\u0635\u0645 \u0645\u0646 \u0627\u0644\u0645\u062E\u0632\u0648\u0646 \u0648\u064A\u0633\u062C\u0644 \u0642\u064A\u062F \u0645\u062A\u0648\u0627\u0632\u0646 \u0641\u064A \u0646\u0641\u0633 \u0627\u0644\u0644\u062D\u0638\u0629."),
      errorLine
    );
    saveButton.addEventListener("click", async () => {
      errorLine.hidden = true;
      const fail2 = (message) => {
        errorLine.textContent = message;
        errorLine.hidden = false;
      };
      const amount = normalize(qtyInput.value === "" ? "0" : qtyInput.value, 3);
      if (amount === null || Number(amount) <= 0) return fail2("\u0627\u0644\u0643\u0645\u064A\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631");
      const price = normalize(priceInput.value === "" ? "0" : priceInput.value, 4);
      if (price === null || Number(price) <= 0) return fail2("\u0627\u0644\u0633\u0639\u0631 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0631\u0642\u0645 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631");
      const itemId = productSelect.value;
      let unitCost;
      try {
        const formula = ctx.store.formulaForProduct(itemId);
        if (!formula) return fail2("\u0645\u0641\u064A\u0634 \u062A\u0631\u0643\u064A\u0628\u0629 \u0645\u0631\u0628\u0648\u0637\u0629 \u0628\u0627\u0644\u0645\u0646\u062A\u062C \u062F\u0647");
        unitCost = ctx.store.productCostPerKg(formula.formula.id);
      } catch (error) {
        return fail2(errorText(error));
      }
      const total = (Number(amount) * Number(price)).toFixed(4);
      const cogs = costOfSales(amount, unitCost);
      const invoiceId = newOpId("invoice");
      const docNo = ctx.store.nextInvoiceNo();
      const date = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      let entry;
      try {
        entry = buildSalesInvoiceEntry(
          {
            invoiceId,
            docNo,
            invoiceDate: date,
            revenue: total,
            taxTotal: "0",
            total,
            cogs,
            partyId: "CASH",
            costCenterId: null
          },
          SALES_RULES
        );
      } catch (error) {
        return fail2(errorText(error));
      }
      try {
        ctx.store.applyMovement({
          opId: `invoice-out:${invoiceId}`,
          itemId,
          kind: "out",
          qty: amount,
          unitCost,
          reason: `\u0628\u064A\u0639 \u0641\u0627\u062A\u0648\u0631\u0629 ${docNo}`
        });
        ctx.store.createInvoice({ invoiceId, docNo, date, itemId, qty: amount, unitPrice: price, total, cogs, entry });
        await ctx.store.persist();
      } catch (error) {
        return fail2(errorText(error));
      }
      sheet.close();
      ctx.refresh();
      toast("\u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629 \u0648\u0627\u0644\u0642\u064A\u062F \u0627\u062A\u0633\u062C\u0644\u0648\u0627");
    });
    const sheet = openSheet({ title: "\u0641\u0627\u062A\u0648\u0631\u0629 \u0628\u064A\u0639", body: form, footer: h("div", {}, saveButton) });
  }
  function renderJournal(ctx) {
    const entries = ctx.store.entries();
    const wrapper = h("section", {});
    wrapper.append(
      h(
        "div",
        { class: "section-head" },
        h("h2", {}, "\u0627\u0644\u0642\u064A\u0648\u062F"),
        h("span", { class: "count-pill" }, `${entries.length} \u0642\u064A\u062F`)
      )
    );
    if (entries.length === 0) {
      wrapper.append(
        emptyState({
          title: "\u0645\u0641\u064A\u0634 \u0642\u064A\u0648\u062F",
          message: "\u0643\u0644 \u0641\u0627\u062A\u0648\u0631\u0629 \u0628\u064A\u0639 \u0628\u062A\u0637\u0644\u0639 \u0642\u064A\u062F \u0645\u062A\u0648\u0627\u0632\u0646\u060C \u0648\u0647\u064A\u0638\u0647\u0631 \u0647\u0646\u0627 \u0628\u0633\u0637\u0648\u0631\u0647.",
          actionLabel: "\u0631\u0648\u062D \u0644\u0644\u0641\u0648\u0627\u062A\u064A\u0631",
          onAction: () => {
            window.location.hash = "#/invoices";
          }
        })
      );
      return wrapper;
    }
    const list = h("ul", { class: "list" });
    for (const entry of entries) {
      const balanced = Number(entry.total_debit) === Number(entry.total_credit);
      const button = h(
        "button",
        { class: "row", type: "button" },
        h("span", { class: "row-avatar" }, "\u0642"),
        h(
          "span",
          { class: "row-body" },
          h("span", { class: "row-title" }, `${entry.doc_no ?? ""} ${entry.description ?? ""}`.trim()),
          h(
            "span",
            { class: "row-meta" },
            h("span", { class: "chip chip-muted" }, formatDate(entry.entry_date)),
            h("span", { class: "chip" }, balanced ? "\u0645\u062A\u0648\u0627\u0632\u0646" : "\u063A\u064A\u0631 \u0645\u062A\u0648\u0627\u0632\u0646"),
            h("span", {}, `${entry.lines} \u0633\u0637\u0631`)
          )
        ),
        h("span", { class: "row-end" }, money(entry.total_debit), h("small", {}, "\u0645\u062F\u064A\u0646"))
      );
      button.addEventListener("click", () => ctx.openEntry(entry.id));
      list.append(h("li", {}, button));
    }
    wrapper.append(list);
    return wrapper;
  }
  function renderEntry(ctx, entryId) {
    const entry = ctx.store.entries().find((row2) => row2.id === entryId);
    if (!entry) {
      window.location.hash = "#/journal";
      return h("div", {});
    }
    const lines = ctx.store.entryLines(entryId);
    const debit = lines.reduce((sum, line2) => sum + Number(line2.debit), 0);
    const credit = lines.reduce((sum, line2) => sum + Number(line2.credit), 0);
    const card = h("div", { class: "card" }, h("h3", {}, "\u0633\u0637\u0648\u0631 \u0627\u0644\u0642\u064A\u062F"));
    const table = h("div", { class: "kv" });
    for (const line2 of lines) {
      const amount = Number(line2.debit) > 0 ? line2.debit : line2.credit;
      const side = Number(line2.debit) > 0 ? "\u0645\u062F\u064A\u0646" : "\u062F\u0627\u0626\u0646";
      table.append(
        h(
          "div",
          {},
          h("dt", {}, `${accountLabel(line2.account_id)} \xB7 ${side}`),
          h("dd", {}, money(amount), h("small", { class: "muted" }, ` ${line2.account_id}`))
        )
      );
    }
    table.append(
      h("div", { style: "border-top:1px solid #e2e8f0;padding-top:8px" }, h("dt", {}, "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0645\u062F\u064A\u0646"), h("dd", {}, money(debit))),
      h("div", {}, h("dt", {}, "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u062F\u0627\u0626\u0646"), h("dd", {}, money(credit)))
    );
    card.append(table);
    const statusRow = entry.status === "reversed" ? h("p", { class: "muted" }, "\u0627\u0644\u0642\u064A\u062F \u062F\u0647 \u0627\u062A\u0639\u0643\u0633 \u0628\u0642\u064A\u062F \u062A\u0627\u0646\u064A") : null;
    const reverseButton = entry.status === "posted" ? (() => {
      const button = h("button", { class: "btn btn-ghost btn-block", type: "button", style: "margin-top:10px" }, "\u0627\u0639\u0643\u0633 \u0627\u0644\u0642\u064A\u062F");
      button.addEventListener(
        "click",
        () => openReversalSheet({ store: ctx.store, refresh: ctx.refresh }, entryId, () => {
        })
      );
      return button;
    })() : null;
    const balance = h(
      "div",
      { class: debit === credit ? "total-bar good" : "total-bar bad", style: "margin-top:12px" },
      h("span", {}, debit === credit ? "\u0627\u0644\u0642\u064A\u062F \u0645\u062A\u0648\u0627\u0632\u0646" : "\u0627\u0644\u0642\u064A\u062F \u0645\u0634 \u0645\u062A\u0648\u0627\u0632\u0646"),
      h("span", {}, `${money(debit)} = ${money(credit)}`)
    );
    return h(
      "section",
      {},
      h(
        "div",
        { class: "card" },
        h("h3", {}, "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0642\u064A\u062F"),
        h(
          "div",
          { class: "kv" },
          h("div", {}, h("dt", {}, "\u0631\u0642\u0645 \u0627\u0644\u0645\u0633\u062A\u0646\u062F"), h("dd", {}, entry.doc_no ?? "-")),
          h("div", {}, h("dt", {}, "\u0627\u0644\u062A\u0627\u0631\u064A\u062E"), h("dd", {}, formatDate(entry.entry_date))),
          h("div", {}, h("dt", {}, "\u0627\u0644\u0648\u0635\u0641"), h("dd", {}, entry.description ?? "-"))
        )
      ),
      card,
      balance,
      statusRow,
      reverseButton
    );
  }

  // src/main.ts
  var screen = document.getElementById("screen");
  var titleEl = document.getElementById("screen-title");
  var subtitleEl = document.getElementById("screen-subtitle");
  var actionEl = document.getElementById("topbar-action");
  var app = document.getElementById("app");
  var tabbar = document.getElementById("tabbar");
  var subtabbar = document.getElementById("subtabbar");
  if (!screen || !titleEl || !subtitleEl || !actionEl || !app || !tabbar || !subtabbar) {
    throw new Error("\u0647\u064A\u0643\u0644 \u0627\u0644\u0635\u0641\u062D\u0629 \u0646\u0627\u0642\u0635");
  }
  var store = null;
  function parseRoute() {
    const hash = window.location.hash.replace(/^#\/?/, "");
    const parts = hash.split("/").filter(Boolean);
    if (parts[0] === "formulas" && parts[1]) return { name: "formula", id: parts[1] };
    if (parts[0] === "formulas") return { name: "formulas" };
    if (parts[0] === "stock") return { name: "stock" };
    if (parts[0] === "invoices") return { name: "invoices" };
    if (parts[0] === "journal" && parts[1]) return { name: "entry", id: parts[1] };
    if (parts[0] === "journal") return { name: "journal" };
    if (parts[0] === "production" && parts[1]) return { name: "mo", id: parts[1] };
    if (parts[0] === "production") return { name: "production" };
    if (parts[0] === "purchasing" && parts[1] === "po" && parts[2]) return { name: "po", id: parts[2] };
    if (parts[0] === "purchasing") return { name: "purchasing" };
    if (parts[0] === "sales" && parts[1] === "quote" && parts[2]) return { name: "quote", id: parts[2] };
    if (parts[0] === "sales") return { name: "sales" };
    if (parts[0] === "cashier") return { name: "cashier" };
    if (parts[0] === "accounting" && parts[1]) {
      const views = ["accounts", "trial", "income", "balance", "centers", "closing"];
      const view = views.find((item) => item === parts[1]);
      if (view) return { name: "acc", view };
    }
    if (parts[0] === "accounting") return { name: "accounting" };
    return { name: "materials" };
  }
  var GROUPS = [
    {
      id: "stock",
      label: "\u0627\u0644\u0645\u062E\u0632\u0648\u0646",
      sections: [
        { tab: "materials", label: "\u0627\u0644\u0645\u0648\u0627\u062F \u0627\u0644\u062E\u0627\u0645", hash: "#/materials" },
        { tab: "formulas", label: "\u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0627\u062A", hash: "#/formulas" },
        { tab: "stock", label: "\u0627\u0644\u0645\u062E\u0632\u0646", hash: "#/stock" },
        { tab: "production", label: "\u0627\u0644\u062A\u0635\u0646\u064A\u0639", hash: "#/production" }
      ]
    },
    {
      id: "sell",
      label: "\u0627\u0644\u0628\u064A\u0639",
      sections: [
        { tab: "invoices", label: "\u0627\u0644\u0641\u0648\u0627\u062A\u064A\u0631", hash: "#/invoices" },
        { tab: "sales", label: "\u0627\u0644\u0645\u0628\u064A\u0639\u0627\u062A", hash: "#/sales" },
        { tab: "cashier", label: "\u0627\u0644\u0643\u0627\u0634\u064A\u0631", hash: "#/cashier" }
      ]
    },
    {
      id: "buy",
      label: "\u0627\u0644\u0634\u0631\u0627\u0621",
      sections: [{ tab: "purchasing", label: "\u0627\u0644\u0645\u0634\u062A\u0631\u064A\u0627\u062A", hash: "#/purchasing" }]
    },
    {
      id: "acc",
      label: "\u0627\u0644\u062D\u0633\u0627\u0628\u0627\u062A",
      sections: [
        { tab: "journal", label: "\u0627\u0644\u0642\u064A\u0648\u062F", hash: "#/journal" },
        { tab: "accounts", label: "\u062F\u0644\u064A\u0644 \u0627\u0644\u062D\u0633\u0627\u0628\u0627\u062A", hash: "#/accounting/accounts" },
        { tab: "accounting", label: "\u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631", hash: "#/accounting" }
      ]
    }
  ];
  function renderNav(tabName) {
    const group = GROUPS.find((item) => item.sections.some((section) => section.tab === tabName)) ?? GROUPS[0];
    let indicator = tabbar.querySelector(".tab-indicator");
    if (!indicator) {
      indicator = h("span", { class: "tab-indicator", "aria-hidden": "true" });
      tabbar.append(indicator);
    }
    for (const old of Array.from(tabbar.querySelectorAll(".tab"))) old.remove();
    const tabs = GROUPS.map((item) => {
      const link = h(
        "a",
        { class: "tab", href: item.sections[0].hash, "data-group": item.id },
        h("span", { class: "tab-dot", "aria-hidden": "true" }),
        h("span", {}, item.label)
      );
      if (item.id === group.id) link.setAttribute("aria-current", "page");
      return link;
    });
    for (const tab of tabs) tabbar.insertBefore(tab, indicator);
    const place = () => {
      const active = tabbar.querySelector('.tab[aria-current="page"]');
      if (!active || !indicator) return;
      indicator.style.width = `${active.offsetWidth}px`;
      indicator.style.transform = `translateX(${active.offsetLeft}px)`;
    };
    place();
    requestAnimationFrame(place);
    if (group.sections.length > 1) {
      subtabbar.hidden = false;
      const subs = group.sections.map((section) => {
        const link = h("a", { class: "subtab", href: section.hash, "data-tab": section.tab }, section.label);
        if (section.tab === tabName) link.setAttribute("aria-current", "page");
        return link;
      });
      subtabbar.replaceChildren(...subs);
    } else {
      subtabbar.hidden = true;
      subtabbar.replaceChildren();
    }
  }
  function setSection(section, tabName) {
    app.dataset.section = section;
    renderNav(tabName);
  }
  function setAction(label, onClick) {
    actionEl.hidden = label === null;
    actionEl.textContent = label ?? "";
    actionEl.onclick = onClick ?? null;
  }
  function openEntry(id) {
    window.location.hash = `#/journal/${id}`;
  }
  function ops() {
    return { store, refresh: render, openEntry };
  }
  function render() {
    renderScreen();
    if (screen) animateNumbers(screen);
  }
  function renderScreen() {
    if (!store) return;
    const route = parseRoute();
    screen.replaceChildren();
    if (route.name === "materials") {
      titleEl.textContent = "\u0627\u0644\u0645\u0648\u0627\u062F \u0627\u0644\u062E\u0627\u0645";
      subtitleEl.textContent = "\u0627\u0644\u0623\u0635\u0646\u0627\u0641 \u0627\u0644\u0644\u064A \u0628\u062A\u0634\u062A\u0631\u064A\u0647\u0627 \u0648\u062A\u0648\u0632\u0646\u0647\u0627";
      setSection("raw-materials", "materials");
      setAction("+ \u062E\u0627\u0645\u0629", () => openMaterialSheet({ store, refresh: render }));
      screen.append(renderMaterials({ store, refresh: render }));
      return;
    }
    if (route.name === "formulas") {
      titleEl.textContent = "\u0627\u0644\u062A\u0631\u0643\u064A\u0628\u0627\u062A";
      subtitleEl.textContent = "\u0627\u0644\u0646\u0633\u0628\u060C \u0627\u0644\u062A\u062D\u062C\u064A\u0645\u060C \u0648\u0627\u0644\u062A\u0643\u0644\u0641\u0629";
      setSection("formulas", "formulas");
      setAction("+ \u062A\u0631\u0643\u064A\u0628\u0629", () => openFormulaSheet({ store, refresh: render, openFormula }));
      screen.append(renderFormulas({ store, refresh: render, openFormula }));
      return;
    }
    if (route.name === "formula") {
      const data = store.getFormula(route.id);
      if (!data) {
        window.location.hash = "#/formulas";
        return;
      }
      titleEl.textContent = data.formula.name_ar;
      subtitleEl.textContent = `\u0625\u0635\u062F\u0627\u0631 ${data.version.version_no} \xB7 ${KIND_LABEL2[data.formula.formula_kind]}`;
      setSection("formulas", "formulas");
      setAction("\u0631\u062C\u0648\u0639", () => {
        window.location.hash = "#/formulas";
      });
      screen.append(renderFormulaDetail({ store, refresh: render, openFormula }, data));
      return;
    }
    if (route.name === "stock") {
      titleEl.textContent = "\u0627\u0644\u0645\u062E\u0632\u0646";
      subtitleEl.textContent = "\u0631\u0635\u064A\u062F \u0643\u0644 \u0635\u0646\u0641 \u0648\u062D\u0631\u0643\u0627\u062A\u0647";
      setSection("inventory", "stock");
      store.ensureSalesColumns();
      store.listFinishedProducts();
      const balances = store.balances();
      setAction(
        balances.length > 0 ? "+ \u062D\u0631\u0643\u0629" : null,
        balances.length > 0 ? () => openMovementSheet(ops(), balances[0].item) : void 0
      );
      screen.append(renderStock(ops()));
      return;
    }
    if (route.name === "invoices") {
      titleEl.textContent = "\u0641\u0648\u0627\u062A\u064A\u0631 \u0627\u0644\u0628\u064A\u0639";
      subtitleEl.textContent = "\u062E\u0635\u0645 \u0645\u062E\u0632\u0648\u0646 \u0648\u0642\u064A\u062F \u0645\u062A\u0648\u0627\u0632\u0646";
      setSection("invoices", "invoices");
      const products = store.listFinishedProducts();
      setAction(products.length > 0 ? "+ \u0641\u0627\u062A\u0648\u0631\u0629" : null, products.length > 0 ? () => openInvoiceSheet(ops(), products) : void 0);
      screen.append(renderInvoices(ops()));
      return;
    }
    if (route.name === "journal") {
      titleEl.textContent = "\u0627\u0644\u0642\u064A\u0648\u062F";
      subtitleEl.textContent = "\u0643\u0644 \u0642\u064A\u062F \u0628\u0633\u0637\u0648\u0631\u0647 \u0648\u0645\u062F\u064A\u0646\u0647 \u0648\u062F\u0627\u0626\u0646\u0647";
      setSection("accounting", "journal");
      setAction("\u0627\u0644\u0641\u0648\u0627\u062A\u064A\u0631", () => {
        window.location.hash = "#/invoices";
      });
      screen.append(renderJournal(ops()));
      return;
    }
    if (route.name === "accounting") {
      titleEl.textContent = "\u0627\u0644\u062D\u0633\u0627\u0628\u0627\u062A";
      subtitleEl.textContent = "\u0645\u064A\u0632\u0627\u0646 \u0648\u0645\u0631\u0627\u062C\u0639\u0629 \u0648\u062A\u0642\u0627\u0631\u064A\u0631";
      setSection("accounting", "accounting");
      setAction(null);
      screen.append(renderAccounting({ store, refresh: render, navigate }));
      return;
    }
    if (route.name === "acc") {
      const titles = {
        accounts: "\u062F\u0644\u064A\u0644 \u0627\u0644\u062D\u0633\u0627\u0628\u0627\u062A",
        trial: "\u0645\u064A\u0632\u0627\u0646 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629",
        income: "\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u062F\u062E\u0644",
        balance: "\u0627\u0644\u0645\u064A\u0632\u0627\u0646\u064A\u0629 \u0627\u0644\u0639\u0645\u0648\u0645\u064A\u0629",
        centers: "\u0645\u0631\u0627\u0643\u0632 \u0627\u0644\u062A\u0643\u0644\u0641\u0629",
        closing: "\u0625\u0642\u0641\u0627\u0644 \u0627\u0644\u0641\u062A\u0631\u0629"
      };
      titleEl.textContent = titles[route.view] ?? "\u0627\u0644\u062D\u0633\u0627\u0628\u0627\u062A";
      subtitleEl.textContent = "\u0645\u0646 \u0627\u0644\u0642\u064A\u0648\u062F \u0627\u0644\u0645\u0631\u062D\u0651\u0644\u0629";
      setSection("accounting", route.view === "accounts" ? "accounts" : "accounting");
      setAction("\u0631\u062C\u0648\u0639", () => {
        window.location.hash = "#/accounting";
      });
      const ctx = { store, refresh: render, navigate };
      const view = route.view;
      if (view === "accounts") screen.append(renderAccounts(ctx));
      else if (view === "trial") screen.append(renderTrial(ctx));
      else if (view === "income") screen.append(renderIncome(ctx));
      else if (view === "balance") screen.append(renderBalanceSheet(ctx));
      else if (view === "centers") screen.append(renderCenters(ctx));
      else screen.append(renderClosing(ctx));
      return;
    }
    if (route.name === "sales") {
      titleEl.textContent = "\u0627\u0644\u0645\u0628\u064A\u0639\u0627\u062A";
      subtitleEl.textContent = "\u0639\u0645\u0644\u0627\u0621 \u0648\u0639\u0631\u0648\u0636 \u0623\u0633\u0639\u0627\u0631 \u0648\u0641\u0648\u0627\u062A\u064A\u0631";
      setSection("sales", "sales");
      setAction("+ \u0639\u0631\u0636 \u0633\u0639\u0631", () => openQuoteSheet({ store, refresh: render, openQuote }));
      screen.append(renderSales({ store, refresh: render, openQuote }));
      return;
    }
    if (route.name === "quote") {
      const quote = store.quoteRow(route.id);
      if (!quote) {
        window.location.hash = "#/sales";
        return;
      }
      titleEl.textContent = quote.doc_no;
      subtitleEl.textContent = "\u0639\u0631\u0636 \u0633\u0639\u0631";
      setSection("sales", "sales");
      setAction("\u0631\u062C\u0648\u0639", () => {
        window.location.hash = "#/sales";
      });
      screen.append(renderQuote({ store, refresh: render, openQuote }, route.id));
      return;
    }
    if (route.name === "cashier") {
      titleEl.textContent = "\u0627\u0644\u0643\u0627\u0634\u064A\u0631";
      subtitleEl.textContent = "\u0648\u0631\u062F\u064A\u0629 \u0648\u0646\u0642\u062F\u064A\u0629";
      setSection("cashier", "cashier");
      setAction(null);
      screen.append(renderCashier({ store, refresh: render, openQuote }));
      return;
    }
    if (route.name === "purchasing") {
      titleEl.textContent = "\u0627\u0644\u0645\u0634\u062A\u0631\u064A\u0627\u062A";
      subtitleEl.textContent = "\u0645\u0648\u0631\u062F\u0648\u0646 \u0648\u0623\u0648\u0627\u0645\u0631 \u0634\u0631\u0627\u0621 \u0648\u0627\u0633\u062A\u0644\u0627\u0645";
      setSection("purchasing", "purchasing");
      setAction("+ \u0623\u0645\u0631 \u0634\u0631\u0627\u0621", () => openPoSheet({ store, refresh: render, openPo }));
      screen.append(renderPurchasing({ store, refresh: render, openPo }));
      return;
    }
    if (route.name === "po") {
      const po = store.poRow(route.id);
      if (!po) {
        window.location.hash = "#/purchasing";
        return;
      }
      titleEl.textContent = po.doc_no;
      subtitleEl.textContent = "\u0623\u0645\u0631 \u0634\u0631\u0627\u0621";
      setSection("purchasing", "purchasing");
      setAction("\u0631\u062C\u0648\u0639", () => {
        window.location.hash = "#/purchasing";
      });
      screen.append(renderPo({ store, refresh: render, openPo }, route.id));
      return;
    }
    if (route.name === "production") {
      titleEl.textContent = "\u0627\u0644\u062A\u0635\u0646\u064A\u0639";
      subtitleEl.textContent = "\u0623\u0648\u0627\u0645\u0631 \u0627\u0644\u062A\u0635\u0646\u064A\u0639 \u0648\u0627\u0644\u062C\u0648\u062F\u0629";
      setSection("production", "production");
      setAction("+ \u0623\u0645\u0631 \u062A\u0635\u0646\u064A\u0639", () => openMoSheet({ store, refresh: render, openMo }));
      screen.append(renderProduction({ store, refresh: render, openMo }));
      return;
    }
    if (route.name === "mo") {
      const row2 = store.moRow(route.id);
      if (!row2) {
        window.location.hash = "#/production";
        return;
      }
      titleEl.textContent = row2.doc_no;
      subtitleEl.textContent = "\u0623\u0645\u0631 \u062A\u0635\u0646\u064A\u0639";
      setSection("production", "production");
      setAction("\u0631\u062C\u0648\u0639", () => {
        window.location.hash = "#/production";
      });
      screen.append(renderMo({ store, refresh: render, openMo }, route.id));
      return;
    }
    titleEl.textContent = "\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u0642\u064A\u062F";
    subtitleEl.textContent = "\u0633\u0637\u0631 \u0628\u0633\u0637\u0631";
    setSection("accounting", "journal");
    setAction("\u0631\u062C\u0648\u0639", () => {
      window.location.hash = "#/journal";
    });
    screen.append(renderEntry(ops(), route.id));
  }
  function navigate(hash) {
    window.location.hash = hash;
  }
  function openQuote(id) {
    window.location.hash = `#/sales/quote/${id}`;
  }
  function openPo(id) {
    window.location.hash = `#/purchasing/po/${id}`;
  }
  function openMo(id) {
    window.location.hash = `#/production/${id}`;
  }
  function openFormula(id) {
    window.location.hash = `#/formulas/${id}`;
  }
  async function boot() {
    try {
      store = await Store.open();
    } catch (error) {
      screen.replaceChildren(
        h(
          "div",
          { class: "empty" },
          h("h2", {}, "\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0645\u0627 \u0641\u062A\u062D\u062A\u0634"),
          h("p", {}, String(error instanceof Error ? error.message : error))
        )
      );
      return;
    }
    store.listFinishedProducts();
    if (!window.location.hash) window.location.hash = "#/materials";
    render();
    window.addEventListener("hashchange", render);
  }
  void boot();
})();
