'use strict';
const modelos = (() => {
  function estimateLessonPlan(inputs) {
  const { group, lessonsPerStudent, students, capacity, pricePerLesson, fixedCosts, costPerSession, incomeGoal } =
    inputs;
  const monthlyFee = pricePerLesson === null ? null : pricePerLesson * lessonsPerStudent;

  function scenario(enrolled) {
    const sessions = lessonsPerStudent * (group ? Number(enrolled > 0) : enrolled);
    const costs = fixedCosts + costPerSession * sessions;
    const billedLessons = enrolled * lessonsPerStudent;
    const revenue = monthlyFee === null ? null : monthlyFee * enrolled;

    return {
      sessions,
      costs,
      revenue,
      remaining: revenue === null ? null : revenue - costs,
      minimumPerLesson: billedLessons > 0 ? Math.ceil((costs + incomeGoal) / billedLessons) : null,
    };
  }

  return {
    monthlyFee,
    current: scenario(students),
    full: scenario(capacity),
  };
}

  var IVA_RATE = 0.19;
  /** Semanas por mes: 52 semanas / 12 meses. */
  var WEEKS_PER_MONTH = 52 / 12;
  var SCENARIOS = ['Escenario 1', 'Escenario 2', 'Escenario 3'];

  function blocksIn(hours, minutes) {
    // Whole blocks only; the epsilon absorbs 1.5 * 60 / 90 = 0.9999…
    return Math.floor((hours * 60) / minutes + 1e-9);
  }

  /**
   * input = {
   *   mode: 'bloque' | 'dia', spaces,
   *   // mode 'bloque'
   *   daysPerWeek, hoursPerDay, peakHoursPerDay, blockMinutes, variablePerHour,
   *   // mode 'dia'
   *   peakDaysPerWeek, offDaysPerWeek, variablePerDay,
   *   peakPrice, offPrice, noShowPct, fixedMonthly, investment (optional),
   *   vat: 'si' | 'no' | 'nose',
   *   scenarios: [{ peakPct, offPct }, …] (up to three; empty ones are skipped)
   * }
   * Every number is already parsed (null = empty, NaN = not a number).
   */
  function compute(input) {
    var errors = [];
    function need(value, label, min, max) {
      if (value === null || value === undefined) { errors.push('Falta: ' + label + '.'); return false; }
      if (typeof value !== 'number' || !Number.isFinite(value)) { errors.push(label + ': escribe solo un número.'); return false; }
      if (min !== undefined && value < min) { errors.push(label + ': debe ser ' + min + ' o más.'); return false; }
      if (max !== undefined && value > max) { errors.push(label + ': debe ser ' + max + ' o menos.'); return false; }
      return true;
    }
    var mode = input.mode;
    if (mode !== 'bloque' && mode !== 'dia') {
      errors.push('Falta: cómo se arrienda (por bloques o por día).');
      return { errors: errors };
    }
    need(input.spaces, 'número de canchas o espacios', 1, 1000);
    var unitsPeakWeek = 0, unitsOffWeek = 0, unitHours = null, costPerUnit = 0;
    if (mode === 'bloque') {
      var okDays = need(input.daysPerWeek, 'días de apertura por semana', 1, 7);
      var okHours = need(input.hoursPerDay, 'horas abiertas por día', 0.5, 24);
      var okPeak = need(input.peakHoursPerDay, 'horas punta por día', 0, 24);
      var okBlock = need(input.blockMinutes, 'duración del bloque en minutos', 15, 1440);
      need(input.variablePerHour, 'costo variable por hora de uso', 0);
      if (okHours && okPeak && input.peakHoursPerDay > input.hoursPerDay) {
        errors.push('Las horas punta no pueden ser más que las horas abiertas por día.');
      }
      if (okHours && okBlock && input.blockMinutes > input.hoursPerDay * 60) {
        errors.push('El bloque no puede durar más que las horas abiertas por día.');
      }
      if (okDays && okHours && okPeak && okBlock) {
        unitsPeakWeek = input.daysPerWeek * blocksIn(input.peakHoursPerDay, input.blockMinutes);
        unitsOffWeek = input.daysPerWeek * blocksIn(input.hoursPerDay - input.peakHoursPerDay, input.blockMinutes);
        unitHours = input.blockMinutes / 60;
        costPerUnit = (input.variablePerHour || 0) * unitHours;
      }
    } else {
      var okP = need(input.peakDaysPerWeek, 'días punta por semana', 0, 7);
      var okV = need(input.offDaysPerWeek, 'días valle por semana', 0, 7);
      need(input.variablePerDay, 'costo variable por día de uso', 0);
      if (okP && okV && input.peakDaysPerWeek + input.offDaysPerWeek > 7) {
        errors.push('Los días punta y valle suman más de 7 por semana.');
      }
      if (okP && okV && input.peakDaysPerWeek + input.offDaysPerWeek === 0) {
        errors.push('Escribe al menos un día por semana.');
      }
      unitsPeakWeek = input.peakDaysPerWeek || 0;
      unitsOffWeek = input.offDaysPerWeek || 0;
      costPerUnit = input.variablePerDay || 0;
    }
    need(input.peakPrice, 'precio en horario punta', 0);
    need(input.offPrice, 'precio en horario valle', 0);
    need(input.noShowPct, 'porcentaje de inasistencia sin cobro previo', 0, 100);
    need(input.fixedMonthly, 'costos fijos mensuales', 0);
    if (input.investment !== null && input.investment !== undefined) {
      need(input.investment, 'inversión inicial', 0);
    }
    if (input.vat !== 'si' && input.vat !== 'no' && input.vat !== 'nose') {
      errors.push('Falta: si tus arriendos están afectos a IVA (sí, no o no lo sé).');
    }
    var timed = input.manualMinutes != null || input.assistedMinutes != null;
    if (timed) {
      need(input.manualMinutes, 'minutos de gestión manual por unidad', 0, 1440);
      need(input.assistedMinutes, 'minutos al automatizar por unidad', 0, 1440);
    }
    var scenarios = [];
    (input.scenarios || []).forEach(function (s, index) {
      var name = SCENARIOS[index] || ('Escenario ' + (index + 1));
      var empty = (s.peakPct === null || s.peakPct === undefined) && (s.offPct === null || s.offPct === undefined);
      if (empty) return;
      var a = need(s.peakPct, 'ocupación en punta, ' + name.toLowerCase(), 0, 100);
      var b = need(s.offPct, 'ocupación en valle, ' + name.toLowerCase(), 0, 100);
      if (a && b) scenarios.push({ name: name, peak: s.peakPct / 100, off: s.offPct / 100 });
    });
    if (!scenarios.length) errors.push('Falta: la ocupación esperada de al menos un escenario (punta y valle).');
    if (errors.length) return { errors: errors };

    var n = input.spaces;
    var f = input.vat === 'si' ? 1 + IVA_RATE : 1;
    var i = input.noShowPct / 100;
    var mP = unitsPeakWeek * WEEKS_PER_MONTH;
    var mV = unitsOffWeek * WEEKS_PER_MONTH;
    var capacityUnits = n * (mP + mV);
    if (capacityUnits <= 0) return { errors: ['Con esos horarios no cabe ningún bloque: revisa horas y duración.'] };

    var results = scenarios.map(function (s) {
      var booked = n * (mP * s.peak + mV * s.off);
      var reserved = n * (mP * s.peak * input.peakPrice + mV * s.off * input.offPrice);
      var lost = reserved * i;
      var collected = reserved - lost;
      var net = collected / f;
      var played = booked * (1 - i);
      var variable = played * costPerUnit;
      var result = net - input.fixedMonthly - variable;
      var payback = (input.investment > 0 && result > 0) ? input.investment / result : null;
      return {
        name: s.name,
        occupation: booked / capacityUnits,
        bookedUnits: booked,
        peak: { free: n * mP * (1 - s.peak), reserved: n * mP * s.peak * input.peakPrice },
        off: { free: n * mV * (1 - s.off), reserved: n * mV * s.off * input.offPrice },
        coordinationHours: timed ? {
          manual: booked * input.manualMinutes / 60,
          assisted: booked * input.assistedMinutes / 60,
          difference: booked * (input.manualMinutes - input.assistedMinutes) / 60
        } : null,
        reserved: reserved,
        lostToNoShows: lost,
        lostToNoShowsNet: lost / f,
        lostHours: unitHours === null ? null : booked * i * unitHours,
        collected: collected,
        vat: collected - net,
        net: net,
        variable: variable,
        fixed: input.fixedMonthly,
        result: result,
        paybackMonths: payback
      };
    });

    var margin = n * (1 - i) * (mP * (input.peakPrice / f - costPerUnit) + mV * (input.offPrice / f - costPerUnit));
    var breakEven;
    if (input.fixedMonthly === 0) breakEven = { status: 'ok', occupation: 0 };
    else if (margin <= 0) breakEven = { status: 'none' };
    else {
      var o = input.fixedMonthly / margin;
      breakEven = o > 1 ? { status: 'unreachable', occupation: o } : { status: 'ok', occupation: o };
    }

    return {
      errors: [],
      mode: mode,
      vatSeparated: f !== 1,
      capacity: {
        unitsPeakPerMonth: n * mP,
        unitsOffPerMonth: n * mV,
        units: capacityUnits,
        hours: unitHours === null ? null : capacityUnits * unitHours
      },
      breakEven: breakEven,
      scenarios: results
    };
  }

  // Read-only adapter for a local assistant. Only a bounded scenario is accepted.
  function project(input) {
    var fields = [
      'spaces', 'daysPerWeek', 'hoursPerDay', 'peakHoursPerDay', 'blockMinutes',
      'variablePerHour', 'peakDaysPerWeek', 'offDaysPerWeek', 'variablePerDay',
      'peakPrice', 'offPrice', 'noShowPct', 'fixedMonthly', 'investment',
      'manualMinutes', 'assistedMinutes'
    ];
    var invalid = { errors: ['Usa solo parámetros numéricos del escenario, sin datos del recinto.'] };
    function record(x) { return x && Object.getPrototypeOf(x) === Object.prototype; }
    function valid(x) { return x === null || (Number.isFinite(x) && x >= 0 && x <= 1e12); }
    if (!record(input) || !Array.isArray(input.scenarios) || input.scenarios.length > 3 ||
        !Number.isInteger(input.spaces) || !['bloque', 'dia'].includes(input.mode) ||
        !['si', 'no', 'nose'].includes(input.vat)) return invalid;
    if (!Object.keys(input).every(function (k) {
      return ['mode', 'vat', 'scenarios'].includes(k) || (fields.includes(k) && valid(input[k]));
    })) return invalid;
    if (!input.scenarios.every(function (s) {
      return record(s) && Object.keys(s).every(function (k) {
        return (k === 'peakPct' || k === 'offPct') && valid(s[k]);
      });
    })) return invalid;
    var out = compute(input);
    if (out.errors.length) return out;
    return {
      method: 'vorov.proyeccion.v1', source: '/recursos/calculadora-rentabilidad-canchas#coordinacion',
      limit: 'Escenario declarado. Sin acceso a agenda, disponibilidad ni cobros reales.',
      next: '/sistema-reservas-canchas', result: out
    };
  }


  const ejemplos = {"clases": {"group": true, "lessonsPerStudent": 4, "students": 6, "capacity": 8, "pricePerLesson": 10000, "fixedCosts": 20000, "costPerSession": 5000, "incomeGoal": 160000}, "canchas": {"mode": "bloque", "spaces": 2, "daysPerWeek": 3, "hoursPerDay": 8, "peakHoursPerDay": 2, "blockMinutes": 60, "variablePerHour": 0, "peakPrice": 1000, "offPrice": 500, "noShowPct": 25, "fixedMonthly": 0, "vat": "no", "scenarios": [{"peakPct": 100, "offPct": 50}], "manualMinutes": 6, "assistedMinutes": 3}};
  const limits = {
    lessonsPerStudent:[1,31], students:[0,999], capacity:[1,999], pricePerLesson:[0,999999999],
    fixedCosts:[0,999999999], costPerSession:[0,999999999], incomeGoal:[0,999999999]
  };
  function run(tool, data) {
    const error = {error:'Revisa los campos y sus límites. Usa solo cifras, sin información personal.'};
    if (!data || Object.getPrototypeOf(data)!==Object.prototype) return error;
    if (tool==='clases') {
      if (Object.keys(data).length!==8 || typeof data.group!=='boolean' ||
          !Object.entries(limits).every(([key,[min,max]])=>{
            const v = data[key];
            return (key==='pricePerLesson' && v===null) || (Number.isInteger(v)&&v>=min&&v<=max);
          })) return error;
      if (data.students>data.capacity) return {error:'Los alumnos esperados superan los cupos disponibles.'};
      return {result:estimateLessonPlan(data)};
    }
    if (tool==='canchas') {
      if (data.mode!=='bloque' || !Array.isArray(data.scenarios) || data.scenarios.length!==1 ||
          !data.scenarios[0] || !Number.isInteger(data.daysPerWeek) || !Number.isInteger(data.blockMinutes) ||
          Object.keys(data).length!==Object.keys(ejemplos.canchas).length || Object.keys(data).some(k=>!Object.hasOwn(ejemplos.canchas,k)) || data.vat!=='no' || !Number.isFinite(data.manualMinutes) || !Number.isFinite(data.assistedMinutes) ||
          ['peakPrice','offPrice','variablePerHour','fixedMonthly'].some(k=>!Number.isInteger(data[k]) || data[k]>999999999)) return error;
      const out=project(data);
      if (out.errors) return {error:out.errors[0]};
      return {result:out.result};
    }
    return error;
  }
  return {run,ejemplos};
})();

if (typeof module==='object' && module.exports) {
  module.exports=modelos;
  if (require.main===module) {
    const name=process.argv[2];
    const fail=()=>{process.stderr.write('Usa clases o canchas y un escenario JSON de hasta 4096 bytes.\n');process.exitCode=2};
    (async()=>{
      if (!['clases','canchas'].includes(name) || process.argv.length!==3 || process.stdin.isTTY) return fail();
      let length=0, parts=[];
      for await (const chunk of process.stdin) {
        length+=chunk.length;
        if (length>4096) return fail();
        parts.push(chunk);
      }
      const out=modelos.run(name,JSON.parse(Buffer.concat(parts).toString('utf8')));
      if (out.error) {process.stderr.write(out.error+'\n');process.exitCode=2;return}
      process.stdout.write(JSON.stringify({version:'1.0.0',modelo:name,simulacion:true,...out})+'\n');
    })().catch(fail);
  }
}

