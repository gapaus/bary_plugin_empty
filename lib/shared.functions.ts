'use strict';

export function getDisplaySelect(app: any, device: any, buttons: any, ident: string, model: any = null, command: any = null, title: any = null) {
  device.functions.push({
    title: title ? title : `main.${ident}`,
    type: ident,
    view: 'select',
    model: `device.:ident.status.${model ? model : ident}`,
    value: null,
    buttons,
    data: {
      ident: ':ident',
      command: command ? command : ident,
      value: `:${ident}`
    }
  });
}

export function getRegexValue(regex: any, str: string, index: number): any {
  let result = null;
  let m;
  while ((m = regex.exec(str)) !== null) {
    // This is necessary to avoid infinite loops with zero-width matches
    if (m.index === regex.lastIndex) {
      regex.lastIndex++;
    }

    // The result can be accessed through the `m`-variable.
    m.forEach((match: any, groupIndex: number) => {
      if (groupIndex === index) {
        result = match;
      }
    });
  }
  return result;
}

export function checkTimeoutEx(item: any, ident: string, method: any, timeout = 1000, force = false) {
  if (force || !item[ident] || new Date().getTime() - item[ident] >= timeout) {
    clearTimeout(item[`${ident}_timeout`]);
    item[ident] = new Date().getTime();
    method();
  } else {
    clearTimeout(item[`${ident}_timeout`]);
    item[`${ident}_timeout`] = setTimeout(() => {
      item[ident] = new Date().getTime();
      method();
    }, timeout - (new Date().getTime() - item[ident]));
  }
}

export function parseJson(result: any, params: any, ident = '') {
  Object.keys(params).forEach(key => {
    const newKey = `${ident}${ident ? '/' : ''}${key}`;
    if (params[key] && typeof params[key] === 'object') {
      parseJson(result, params[key], newKey);
    } else {
      result[newKey] = params[key];
    }
  });
}

export function combineObjects(target: any, source: any, check = false, error = false) {
  if (source && Array.isArray(source)) {
    source.forEach(item => {
      if (typeof item === 'object') {
        const item1 = {};
        combineObjects(item1, item);
        target.push(item1);
      } else {
        target.push(item);
      }
    });
  } else if (source) {
    Object.keys(source).forEach(key => {
      if (error && ['body'].indexOf(key) === -1) {
        // console.log('combineObjects', key, source[key]);
      } else if (source[key] === null) {
        target[key] = null;
      } else if (typeof source[key] === 'object') {
        if (!target[key]) {
          if (Array.isArray(source[key])) {
            target[key] = [];
          } else {
            target[key] = {};
          }
        }
        combineObjects(target[key], source[key], false, key === 'error')
      } else {
        if (!check || target[key] === undefined) {
          target[key] = source[key];
        }
      }
    });
  }
}

export function stringToHex(str: string) {
  let result = '';
  for (let i = 0; i < str.length; i++) {
    result += ('0' + str.charCodeAt(i).toString(16)).slice(-2);
  }
  return result;
}

export function removeLast(data: string, chr = '\n') {
  let result = data;
  if (data && data[data.length - 1] === chr) {
    result = data.substring(0, data.length - 1);
  }
  return result
}

export function between(x: number, min: number, max: number) {
  return x >= min && x <= max;
}

export function formatTimeInterval(time: number) {
  time = Math.floor(time / 1000);
  const days = Math.floor(time / 24 / 60 / 60);
  time = time - days * 24 * 60 * 60;
  const hours = Math.floor(time / 60 / 60);
  time = time - hours * 60 * 60;
  const minutes = Math.floor(time / 60);
  // time = time - minutes * 60;

  return `${days ? `${days}d ` : ''}${hours}:${minutes < 10 ? '0' : ''}${minutes}`; //:${time < 10 ? '0' : ''}${time}
}

export function getDeviceIdent(ident: string) {
  return ident.split('.').join('_');
}

export function numToText(n: number) {
  if (Number.isNaN(n)) {
    return '?';
  }
  if (n === 0) {
    return 'ноль';
  }

  const result = [];
  if (n < 0) {
    result.push('минус');
    n = -n;
  }

  const u = n % 10;
  const t = Math.floor(n % 100 / 10);
  const h = Math.floor(n / 100);

  if (h > 0) {
    result.push([
      undefined, 'сто', 'двести', 'триста', 'четыреста',
      'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'
    ][h]);
  }

  if (t === 1) {
    result.push([
      'десять', 'одиннадцать',
      'двенадцать', 'тринадцать',
      'четырнадцать', 'пятнадцать',
      'шестнадцать', 'семнадцать',
      'восемнадцать', 'девятнадцать'
    ][u]);
  } else {
    if (t > 1) {
      result.push([
        undefined, undefined,
        'двадцать', 'тридцать',
        'сорок', 'пятьдесят',
        'шестьдесят', 'семьдесят',
        'восемьдесят', 'девяносто'
      ][t]);
    }
    if (u > 0) {
      result.push([
        undefined, 'один', 'два', 'три', 'четыре',
        'пять', 'шесть', 'семь', 'восемь', 'девять'
      ][u]);
    }
  }

  return result.join(' ');
}

export function formatTime(t: any, options: any, roundToMultipleOf: any) {
  function round(input: any) {
    if (roundToMultipleOf) {
      return roundToMultipleOf * Math.round(input / roundToMultipleOf);
    } else {
      return input
    }
  }

  // leading zero padding
  function autopadding(v: any) {
    return (options.autopaddingChar + v).slice(-2);
  }

  // > 1h ?
  if (t > 3600) {
    return autopadding(Math.floor(t / 3600)) + 'h' + autopadding(round((t % 3600) / 60)) + 'm';

    // > 60s ?
  } else if (t > 60) {
    return autopadding(Math.floor(t / 60)) + 'm' + autopadding(round((t % 60))) + 's';

    // > 10s ?
  } else if (t > 10) {
    return autopadding(round(t)) + 's';

    // default: don't apply round to multiple
  } else {
    return autopadding(t) + 's';
  }
}