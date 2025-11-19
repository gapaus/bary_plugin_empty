import * as path from 'path';
import * as fs from 'fs';
import {EventTypes} from '../enums/EventTypes';
import {baseModule} from './base-module';
import * as winston from 'winston';
import {Mutex} from 'async-mutex';
import {combineObjects} from '../lib/shared.functions';

const {toExtendable} = require('../lib/foibles');
const moment = require('moment');

export const baseDriverModule = toExtendable(class baseDriverModule extends baseModule {

  // @ts-ignore
  lastMemoryUsage;
  // @ts-ignore
  lastMemoryUsageTime;
  // @ts-ignore
  params;
  // @ts-ignore
  config;
  // @ts-ignore
  ident;
  // @ts-ignore
  path;
  // @ts-ignore
  environment;
  // @ts-ignore
  cloud;
  queue: any = {};
  // @ts-ignore
  pluginName;
  // @ts-ignore
  pluginTemplate;
  // @ts-ignore
  statusCache: any = {};
  // @ts-ignore
  logging;
  // @ts-ignore
  logConfig = {'request': false, 'response': false};
  app = {
    // @ts-ignore
    logMessage: (...optionalParameters) => {
      let message = `${this.datetime()} ${this.memoryUsage()}`;
      for (let i = 0; i < optionalParameters.length; i++) {
        const msg = typeof optionalParameters[i] === 'object' ? JSON.stringify(optionalParameters[i], null, 2) : optionalParameters[i];
        message += `${message ? ' ' : ''}${msg}`;
      }
      return message;
    },
    // @ts-ignore
    log: (...optionalParameters) => {
      // @ts-ignore
      if (optionalParameters.length < 1 || this.logConfig[optionalParameters[1]] !== false) {
        if (this.logger) {
          this.logger.info(this.app.logMessage(...optionalParameters));
        } else {
          console.info(this.datetime(), this.memoryUsage(), ...optionalParameters);
        }
      }
    },
    // @ts-ignore
    error: (...optionalParameters) => {
      if (this.logger) {
        this.logger.error(this.app.logMessage(...optionalParameters));
      } else {
        console.error(this.datetime(), this.memoryUsage(), ...optionalParameters);
      }
    },
    // @ts-ignore
    errorEx: (...optionalParameters) => {
      if (this.logger) {
        this.logger.error(this.app.logMessage(...optionalParameters));
      } else {
        console.error(this.datetime(), this.memoryUsage(), ...optionalParameters);
      }
    },
    // @ts-ignore
    debug: (...optionalParameters) => {
      if (this.logger) {
        this.logger.debug(this.app.logMessage(...optionalParameters));
      } else {
        console.debug(this.datetime(), this.memoryUsage(), ...optionalParameters);
      }
    },
    // @ts-ignore
    info: (...optionalParameters) => {
      if (this.logger) {
        this.logger.info(this.app.logMessage(...optionalParameters));
      } else {
        console.info(this.datetime(), this.memoryUsage(), ...optionalParameters);
      }
    }
  };

  constructor() {
    super();
    this.pluginName = process.argv[1].replace(path.extname(process.argv[1]), '.json');
    if (fs.existsSync(this.pluginName)) {
      this.pluginTemplate = eval(`require('${this.pluginName}')`);
    } else {
      this.pluginTemplate = {module: this.id};
    }
  }

  get loadConfig() {
    return false;
  }

  get id() {
    return `driver-${process.argv[2]}`;
  }

  get device_id() {
    return parseInt(process.argv[2]);
  }

  get statusKeys(): any {
    return {
      counter: {interval: 15000, max_interval: 15000},
      voltage: {interval: 15000},
      amperage: {interval: 15000},
      power_usage: {interval: 15000},
      power_load: {interval: 15000, max_interval: 15000},
      temperature: {interval: 15000},
      humidity: {interval: 15000},
      co2: {interval: 15000},
      voc: {interval: 15000},
      sound_level: {interval: 15000},
      illuminance: {interval: 15000},
      motion: {},
      motion_value: {interval: 60000000, min_interval: 60000000},
      value: {interval: 1, min_interval: 1, max_interval: 1},
    };
  }

  datetime() {
    return moment(new Date()).format('HH:mm:ss');
  }

  updateEvents() {
    this.events.push({
      name: 'init-device',
      method: this.initDevice.bind(this)
    });
    this.events.push({
      name: 'connect-device',
      method: this.connect.bind(this)
    });
    this.events.push({
      name: 'delete-device',
      method: this.deleteDevice.bind(this)
    });
    this.events.push({
      name: 'device-command',
      method: this.command.bind(this)
    });
    this.events.push({
      name: 'device-sub-devices',
      method: this.subDevices.bind(this)
    });
    this.events.push({
      name: 'router',
      method: this.router.bind(this)
    });
    this.events.push({
      name: 'subscribe-device',
      method: this.onSubscribeDevice.bind(this)
    });
    this.events.push({
      name: 'mem-usage',
      method: this.memUsage.bind(this)
    });
  }

  // templatesPath2(ident, name = null) {
  //   return path.join('../../', 'templates', ident, name ? name : '');
  // }

  templatesPath(ident: any, name: any = null) {
    return path.join(process.cwd(), 'templates', ident, name ? name : '');
  }

  applicationPath(root: any, needRoot = false) {
    let length = 0;
    switch (__dirname.split(path.sep).pop()) {
      case 'dist':
        length++;
        break;
      case 'core':
        length += needRoot ? 2 : -1;
        break;
    }
    // length += __dirname.split(path.sep).pop() === 'src' ? 0 : (root.split(path.sep).length - __dirname.split(path.sep).length);
    length += root.split(path.sep).length - __dirname.split(path.sep).length;
    if (length < 0) {
      length = 0;
    }
    let result = needRoot ? path.join(root, '../'.repeat(length)) : '../'.repeat(length);
    if (__dirname.split(path.sep).pop() === 'core') {
      // result = `./${result}`;
    }
    return result;
  }

  loadTemplate(ident: any, name: any, options: any = null) {
    // const path = '../templates/';
    const path1 = path.join(process.cwd(), 'templates', ident, name ? name : '');
    try {
      if (options) {
        // return name ? require(`../../templates/${ident}/${name}`)(options) : null;
        return name ? eval(`require('${path1}')`)(options) : null;
      } else {
        // return name ? require(`../../templates/${ident}/${name}`) : null;
        return name ? eval(`require('${path1}')`) : null;
      }
    } catch (e) {
      console.error(`${path1} ${process.cwd()}`);
      // console.error(`${__dirname} ${path} ${JSON.stringify(fs.readdirSync('./templates/homebridge'))}`);
      throw e;
    }
  }

  initDevice(params: any) {
    return new Promise((resolve, reject) => {
      if (this.logging) {
        this.log('initDevice-try', params);
      }
      if (this.initDone) {
        if (this.logging) {
          this.log('initDevice-done2', params);
        }
        return resolve({});
      }
      this.external_driver = params.params && params.params.external_driver;
      if (params.log_path && fs.existsSync(params.log_path)) {
        const logModuleName = `${params.log_path}/${this.pluginTemplate.module}-${this.id}.log`;
        console.log(`LOG: ${logModuleName}`)
        if (!this.logger) {
          this.logger = winston.createLogger({
            transports: [new winston.transports.File({
              format: winston.format.simple(),
              filename: logModuleName,
              maxsize: 10 * 1024 * 1024,
              maxFiles: 5
            })]
          });
        }
      } else {
        console.log(`NOT EXISTS: ${params.log_path}`)
      }

      this.params = params && params.params ? params.params : {};
      this.environment = params ? params.environment : {};
      this.server_id = params ? params.server_id : '';
      this.cloud = params ? params.cloud : false;
      this.ident = params ? params.ident : null;
      this.apppath = params ? params.path : null;
      // this.path = params ? params.path : null;
      this.getConfig().then((data: any) => {
        if (!this.config) {
          this.config = data;
        } // data;
        this.initDeviceEx(() => {
          if (this.logging) {
            this.log('initDevice-done');
          }
          this.ipcApp.emit('init-device', {id: params.id});
          this.initDone = true;
          resolve({});
        }, (error: any) => {
          this.ipcApp.emit('init-device', {id: params.id, error});
          reject(error);
        });
      });
    });
  }

  connect(params: any) {
    if (this.logging) {
      this.log('connect-try', params);
    }
    return new Promise((resolve, reject) => {
      if (this.connectDone) {
        if (this.logging) {
          this.log('connect-done2', params);
        }
        return resolve({});
      }
      this.connectEx(() => {
        if (this.logging) {
          this.log('connect-done');
        }
        this.ipcApp.emit('connect-device', {id: params.id});
        this.connectDone = true;
        resolve({});
      }, (error: any) => {
        this.ipcApp.emit('connect-device', {id: params.id, error});
        reject(error);
      });
    });
  }

  deleteDevice(params: any) {

  }

  command(params: any) {
    if (this.logging) {
      this.log('command-try', typeof params === 'object' ? JSON.stringify(params) : params);
    }
    return new Promise((resolve, reject) => {
      this.commandEx(params.command, params.value, params.params, params.options, (result: any) => {
        if (this.logging) {
          this.log('command-done', this.getLogData(result));
        }
        this.ipcApp.emit('device-command', {id: params.id, result});
        resolve(result);
      }, (error: any) => {
        try {
          if (!params || params.command !== 'status') {
            console.error('ERROR: device-command', params ? params.command : '', JSON.stringify(error));
          }
        } catch (e) {
          if (!params || params.command !== 'status') {
            console.error('ERROR: device-command', params ? params.command : '', error);
          }
        }
        this.ipcApp.emit('device-command', {
          id: params.id,
          error: {ignore: error ? error.ignore : false, message: error ? error.message : ''}
        });
        reject(error);
      }, params.status);
    });
  }

  subDevices(params: any) {
    return new Promise((resolve, reject) => {
      this.getSubDevicesEx((result: any) => {
        this.ipcApp.emit('device-sub-devices', {id: params.id, result});
        resolve(result);
      }, (error: any) => {
        console.error('ERROR: device-sub-devices', params ? JSON.stringify(params) : '', error);
        this.ipcApp.emit('device-sub-devices', {id: params.id, error: {message: error.message}});
        reject(error);
      }, params.zones);
    });
  }

  router(params: any) {
  }

  onSubscribeDevice(params: any) {

  }

  initDeviceEx(resolve: any, reject: any) {
    const name = this.pluginTemplate && this.pluginTemplate.name ? this.pluginTemplate.name : 'SubModule';
    const promises: any = [];
    let timeout = setTimeout(() => {
      this.sendNotify(`${name}: installing dependencies, please wait a few minutes`);
      timeout = null;
    }, 10000);
    if (this.pluginTemplate && this.pluginTemplate.dependencies) {
      Object.keys(this.pluginTemplate.dependencies).forEach(key => {
        if (!this.requireEx.modules[key]) {
          this.requireEx.modules[key] = {version: this.pluginTemplate.dependencies[key]};
        }
        promises.push(this.require(key));
      });
    }
    const mutex = new Mutex();
    mutex.runExclusive(() => {
      Promise.all(promises).then((libs) => {
        if (timeout) {
          clearTimeout(timeout);
        } else {
          this.sendNotify(`${name}: device ready for use!`);
        }
        resolve(libs);
      }).catch(error => {
        reject(error)
      });
    });
  }

  commandEx(command: any, value: any, params: any, options: any, resolve: any, reject: any, status: any) {
    resolve({});
  }

  connectEx(resolve: any, reject: any) {
    resolve({});
  }

  getSubDevicesEx(resolve: any, reject: any, zones: any) {
    resolve({});
  }

  startQueue(ident: any) {
    console.log('startQueue', ident)
    this.queue[ident] = {
      items: 0,
      iterator: 0,
      errors: 0,
    };
  }

  countQueue(ident: any) {
    this.queue[ident].items++;
  }

  doneQueue(ident: any, resolve: any, reject: any, inc = 1, error: any = null) {
    this.queue[ident].iterator += inc;
    console.log('doneQueue', ident, this.queue[ident].iterator, this.queue[ident].items, error)
    if (error && !this.queue[ident].errors) {
      console.log(error);
      this.queue[ident].errors++;
      reject(error);
    } else if (!this.queue[ident].errors && this.queue[ident].iterator === this.queue[ident].items) {
      resolve({});
    }
  }

  /**
   * Проверка дочерних устройств и если дочернего устройства нет, то его создание
   * @param model {string} - имя модели (напр. zigbee2mqtt.subdevice)
   * @param key {string} - идентификатор устройства
   * @param name {string} - имя устройства
   * @param params {Object} - параметры устройства
   * {
   *     icon {string} - имя svg иконки
   *     допустимые имена
   *      light, chandelier, rgb_lamp, rgb_strip, rgb_led, table_lamp, spotlight, sconce, facade_light,
   *      tv, gamepad, music_note, camera, security, intercom, doorlock, night,
   *      home, gates, socket, infrared, faucet, valve, hub, view_column, louvers, marquise,
   *      floor_heater, heater, heater1, convector, humidifier, ac_unit, fan, dryer, cooling, heating, anti-icing,
   *      co2, voc, p2, multisensor, temp_sensor, humidity_sensor, door_sensor, motion, leak, gas_leak, smoke,
   *      kettle, exhaust_hood, fridge, washing_machine, microwave, dish_washer, oven, stove, vacuum_cleaner
   *
   *     identifier {string} - уникальный идентификатор устройства
   *     capabilities {Object[]} - возможности устройства
   *     {
   *        index
   *        access
   *        scale
   *        property
   *        ident - идентификатор
   *        display_name - отображаемое имя
   *        homekit - возможность работы с homekit
   *        yandex - возможность работы с устройствами yandex
   *        sber - возможность работы с устройствами sber
   *        options - дополнительные опции
   *        {
   *            actions - действия
   *            modes - режимы
   *            minValue - минимальное значение
   *            maxValue - макисмальное значение
   *            stepValue - значение шага
   *            value_off - значение, при отключении
   *            value_on - значение при включении
   *        }
   *     }
   *     parent_identifier {string} - идентификатор родительского устройства
   * }
   * @param zone_id {string | null} - имя зоны
   */
  checkSubDevice(model: any, key: any, name: any, params: any, zone_id: any = null) {
    return this.request('check-sub-device', {model, key, name, params, zone_id, device_id: process.argv[2]});
  }

  /**
   * Публикация текущего статуса устройства
   * @param eventType {EventTypes} - текстовый идентификатор события
   * @param optionalParams {Array} - параметры события
   */
  publish(eventType: EventTypes, ...optionalParams: any[]) {
    this.requestEx('publish', {eventType, optionalParams});
  }

  /**
   * Анализ данных события для принятия решения нужно ли публиковать событие
   * (напр. прошло ли нужное кол-во времени или изменились ли данные с прошлой публикации данных)
   * и подготовка этих данных перед публикацией события через функцию publish
   * @param eventType {EventTypes} - текстовый идентификатор события
   * @param status {Object} - данные для события
   */
  publishStatus(eventType: EventTypes, status: any) {
    if (!this.statusCache[eventType]) {
      this.statusCache[eventType] = {status: {}, timestamps: {}};
    }
    if (status && typeof status === 'object') {
      const timestamp = new Date().getTime();
      const keys = Object.keys(status);
      let send = false;
      keys.forEach(key => {
        const key1 = key !== 'motion_value' ? key.split('_').slice(0, -1).join('_') : key;
        const needSend = () => {
          send = true;
          this.statusCache[eventType]['status'][key] = status[key];
          this.statusCache[eventType]['timestamps'][key] = timestamp;
        };
        const diff = this.statusCache[eventType]['timestamps'][key] ? timestamp - this.statusCache[eventType]['timestamps'][key] : 60000;
        let changed = typeof status[key] === 'object' ?
          JSON.stringify(status[key]) !== JSON.stringify(this.statusCache[eventType]['status'][key]) :
          (status[key] !== this.statusCache[eventType]['status'][key] || key === 'preview');
        const status_key = this.statusKeys[key1];
        const max_interval = status_key && status_key.max_interval ? status_key.max_interval : 60000;
        if (key1 === 'motion' && changed && !status[key] && this.statusCache[eventType]['status'][key] &&
          timestamp - this.statusCache[eventType]['timestamps'][key] < 15000) {
          changed = false;
        }
        if (changed || diff >= 60000) {
          if (typeof status[key] === 'number' && this.statusCache[eventType]['status'][key] && diff < max_interval) {
            const percent = Math.abs(100 - status[key] * 100 / this.statusCache[eventType]['status'][key]);
            const min_percent = status_key && status_key.min_percent ? status_key.min_percent : 1;
            const max_percent = status_key && status_key.max_percent ? status_key.max_percent : 10;
            const interval = status_key && status_key.interval ? status_key.interval : 15000;
            const min_interval = status_key && status_key.min_interval ? status_key.min_interval : 3000;
            if ((percent > min_percent && diff >= interval) || (percent > max_percent && diff > min_interval)) {
              needSend();
            }
          } else {
            needSend();
          }
        }
      });
      if (send) {
        const result: any = {parent_identifier: this.device_id};
        Object.keys(this.statusCache[eventType]['status']).forEach(key => {
          if (this.statusCache[eventType]['timestamps'][key] === timestamp || key === 'connected') {
            result[key] = this.statusCache[eventType]['status'][key];
            if (key === 'motion' && status['motion_value']) {
              result['motion_value'] = status['motion_value'];
            }
          }
        });
        this.publish(eventType, result);
      }
    }
  }

  eventTypeStatus(className: any, identifier: any = null, key: any = null) {
    return `status->${className}${identifier ? `->${identifier}` : ''}${key ? `->${key}` : ''}`;
  }

  /**
   * Отправка (запрос) сообщения message клиенту
   * @param message {string} - сообщение для отправки
   */
  sendNotify(message: any, options: any = null) {
    this.requestEx('notify', {message, options});
  }

  sendNotifyEx(body: any) {
    this.requestEx('notify-ex', body);
  }

  sendPushNotification(message: any, email: any, title: any) {
    this.requestEx('send-notification', {message, email, title});
  }

  /**
   * Получение (запрос) списка устройств
   */
  getDevices(params = {}) {
    return this.request('application->getDevices', params);
  }

  getConfig() {
    return this.request('application->getConfig', {});
  }

  getDeviceCustomData(ident: string, custom_data_id: any) {
    return this.request('application->getDeviceCustomData', {ident, custom_data_id});
  }

  cloudRequest(params: any) {
    return this.request('application->cloudRequest', params);
  }

  options1(options: any) {
    const include = (options: any) => {
      if (options.include) {
        options.include.forEach((incl: any) => {
          incl.model = incl.model.tableName;
          include(incl);
        });
      }
      if (options.where) {
        Object.keys(options.where).forEach(key => {
          if (options.where[key] && typeof options.where[key] === 'object' && !Array.isArray(options.where[key])) {
            const check = (key1: any, key2: string) => {
              if (options.where[key][key1]) {
                options.where[key][key2] = options.where[key][key1];
                delete options.where[key][key1];
              }
            };
            check(Symbol.for('gt'), '>');
            // check(this.app.Sequelize.Op.lt, '<');
            // check(this.app.Sequelize.Op.gte, '>=');
            // check(this.app.Sequelize.Op.lte, '<=');
            // check(this.app.Sequelize.Op.like, 'LIKE');
          }
        });
      }
    };
    include(options);
  }

  getTable(table: string, options: any) {
    this.options1(options);
    return this.request('application->getTable', {table, options});
  }

  createTable(table: string, options: any) {
    this.options1(options);
    return this.request('application->createTable', {table, options});
  }

  updateTable(table: string, options: any, where: any) {
    this.options1(options);
    return this.request('application->updateTable', {table, options, where});
  }

  /**
   * Вызов (запрос) команды другого устройства
   * @param ident {string} - идентификатор устройства
   * @param command {string} - команда для устройства
   * @param data {Object} - данные для команды
   * @param value {any}- значение для команды устройства
   */
  deviceCommand(ident: any, command: any, data: any, value: any) {
    return this.request('application->deviceCommand', {ident, command, data, value});
  }

  getDisplay(ident: any) {
    return this.request('application->getDisplay', {ident});
  }

  deviceEvent(ident: string, event: string, data: any) {
    return this.request('application->deviceEvent', {ident, event, data});
  }

  subscribeDevice(ident: string, event: any) {
    return this.request('application->subscribeDevice', {parent_id: this.device_id, ident, event});
  }

  setBackup(options: any) {
    return this.request('application->setBackup', {options});
  }

  memUsage(params: any) {
    return new Promise((resolve, reject) => {
      this.ipcApp.emit('mem-usage', {id: params.id, result: process.memoryUsage()});
      resolve({})
    });
  }

  memoryUsage() {
    const time = new Date().getTime();
    if (!this.lastMemoryUsage || time - this.lastMemoryUsageTime >= 1000) {
      this.lastMemoryUsage = process.memoryUsage();
      this.lastMemoryUsageTime = time;
    }
    const formatMem = (ident: any) => {
      return `${ident}: ${Math.round(this.lastMemoryUsage[ident] / 1024 / 1024 * 100) / 100}MB`;
    };

    // return `${formatMem('rss')}; ${formatMem('heapTotal')}; ${formatMem('heapUsed')}; ${formatMem('external')};`;
    return `${formatMem('rss')};`;
  }

  log(...optionalParameters: any) {
    this.app.log(...optionalParameters);
  }

  error(...optionalParameters: any) {
    this.app.errorEx(...optionalParameters);
  }

  /**
   * Запрос с именем события и параметрами (обертка над request базового класса) с ожиданием ответа
   * @param eventName {string} - имя запроса
   * @param params {Object} - параметры запроса
   */
  request(eventName: any, params = {}) {
    if (this.logging) {
      this.log('request', eventName, typeof params === 'object' ? JSON.stringify(params) : params);
    }
    return super.request(eventName, params);
  }

  getLogData(data: any) {
    const logParams: any = {};
    combineObjects(logParams, data);
    if (logParams && logParams['optionalParams'] && logParams['optionalParams'][0] && logParams['optionalParams'][0]['preview']) {
      logParams['optionalParams'][0]['preview'] = '<<<DATA>>>';
    }
    if (logParams && logParams['optionalParams'] && logParams['optionalParams'][0] && logParams['optionalParams'][0]['snapshot']) {
      logParams['optionalParams'][0]['snapshot'] = '<<<DATA>>>';
    }
    if (logParams && logParams['preview']) {
      logParams['preview'] = '<<<DATA>>>';
    }
    if (logParams && logParams['snapshot']) {
      logParams['snapshot'] = '<<<DATA>>>';
    }
    return logParams;
  }

  /**
   * Запрос с именем события и параметрами (обертка над request базового класса) без ожидания ответа
   * @param eventName {string} - имя запроса
   * @param params {Object} - параметры запроса
   */
  requestEx(eventName: any, params = {}) {
    if (this.logging) {
      this.log('requestEx', eventName, this.getLogData(params));
    }
    return super.requestEx(eventName, params);
  }

});