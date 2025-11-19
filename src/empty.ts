import {baseDriverModule} from '../core/base-driver-module';
import {EventTypes} from '../enums/EventTypes';
import {inspect} from 'util';

class Empty extends baseDriverModule {

  /**
   * Инициализация плагина
   * @param resolve {Promise} - удачно завершить функцию с результатом
   * @param reject {Promise} - выход из функции с передачей ошибки на верхний уровень
   */
  initDeviceEx(resolve, reject) {
    // Вызов конструктора инициализации плагина
    // тут происходит подключение библиотек, создание инстансов очередей и тп
    super.initDeviceEx(() => {
      resolve({});
    }, reject);

  }

  /**
   * Коннект плагина непосредственно к устройству, с которым плагин работает
   * (коннект к порту устройства, авторизация на устройстве и т.п.)
   * @param resolve {Promise} - удачно завершить функцию с результатом
   * @param reject {Promise} - выход из функции с передачей ошибки на верхний уровень
   */
  connectEx(resolve, reject) {
    super.getDevices({currentStatus: true}).then(data => {
      this.appDevices = data;
      this.appDevices.forEach(device => {
        this.subscribeDevice(device.ident, 'changed_power');
      });
    });
    resolve({});
  }

  /**
   * Внешние вызовы команд плагина
   * @param command {string} - строка команды (напр. get_device_custom_data)
   * @param value - данные для вызываемой команды
   * @param params {Object} - параметры плагина, задаются в настройках плагина
   * @param options {Object} - опции вызова команды
   * {
   *   "id" - идентификатор драйвера, у него может быть много дочерних устройств (напр. zigbee2mqtt)
   *   "ident" - идентификатор устройства
   *   "device_id" - идентификатор дочернего устройства, для которого команда вызвана
   *   "class_name" - имя класса устройств
   * }
   * @param resolve {Promise} - удачно завершить функцию с результатом
   * @param reject {Promise} - выход из функции с передачей ошибки на верхний уровень
   * @param status {JSON} - json с текущим статусом устройства для которого вызывается команда
   */
  commandEx(command, value, params, options, resolve, reject, status) {
    resolve({});
  }

  onSubscribeDevice(params: any) {
    const device = this.appDevices.find(item => item.ident === params.ident);
    this.app.log('onSubscribeDevice', JSON.stringify(params), !!device)
    if (device) {
      device.currentStatus = params.currentStatus;
      // this.updateDeviceCurrentStatus();
    }
  }


  /**
   * Запрос за устройствами для плагина (напр. камеры)
   * @param resolve {Promise} - удачно завершить функцию с результатом
   * @param reject {Promise} - выход из функции с передачей ошибки на верхний уровень
   * @param zones {Object[]}- список созданных в приложении зон из БД (зоны с комнатами, напр. зона Гараж, внутри c комнатами)
   */
  getSubDevicesEx(resolve, reject, zones) {
    // Пример ответа
    // [{
    //   class_name {string} - имя родительского класса устройств
    //   identifier {string} - идентификатор устройства
    //   name {string | null} - имя устройства
    //   zone_name {string} - имя зона устройства
    //   params: {
    //     icon {string} - имя svg иконки
    //     допустимые имена
    //         light, chandelier, rgb_lamp, rgb_strip, rgb_led, table_lamp, spotlight, sconce, facade_light,
    //         tv, gamepad, music_note, camera, security, intercom, doorlock, night,
    //         home, gates, socket, infrared, faucet, valve, hub, view_column, louvers, marquise,
    //         floor_heater, heater, heater1, convector, humidifier, ac_unit, fan, dryer, cooling, heating, anti-icing,
    //         co2, voc, p2, multisensor, temp_sensor, humidity_sensor, door_sensor, motion, leak, gas_leak, smoke,
    //         kettle, exhaust_hood, fridge, washing_machine, microwave, dish_washer, oven, stove, vacuum_cleaner
    //     identifier - идентификатор устройства
    //   }
    // }]

    resolve([]);
  }
}

process.on('uncaughtException', (err) => {
  console.error(`${err ? err.message : inspect(err)}`);
});

// Создание инстанса плагина
const app = new Empty();
app.logging = true;
// Для ручного старта/отладки плагина
// app.initDevice({
//   params: {
//     // port: '192.168.1.7:20108',
//     // port: '0.0.0.0:20108',
//     port: '/dev/tty.usbserial-144230',
//     baud_rate: 9600,
//     timeout: 500,
//     poll_interval: 10
//   }
// }).then(() => {
//   app.connect({id: 1}).then(() => {
//     app.subDevices({})
//   })
// })
