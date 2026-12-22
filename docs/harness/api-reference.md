---
description: Every call a test makes on Driverforge Harness, to load a Control4 driver, drive it, play the devices and services it talks to, and check what it did.
---

# Harness API

The calls a [unit test](/test/unit-tests) makes on
[Harness](/test/harness). `harness` is what `Harness.new()` returns and
`driver` is what `harness:Load()` returns.

## Setting up

| Call                                                                                          | Does                                                                                                                                                                     |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Harness.new(options)`                                                                        | A new, empty project. Options: `osVersion` to run as a Control4 OS other than the `driver.xml` minimum, `startTime` (Unix time), `seed`                                  |
| `harness:Load({ driver = "src/driver.lua", xml = "src/driver.xml" })`                         | Adds a driver to the project and runs `OnDriverInit` and `OnDriverLateInit`. `driver` may be a list of files; `properties` sets starting values; `id` sets the device ID |
| `Harness.Mock(name, fn, since)` in `spec/harness_ext.lua`, `harness:Mock(name, fn)` in a test | Mocks a call for every test, or for one. See [Mocking a call](/test/harness#mocking-a-call)                                                                              |

## Driving the driver

| Call                                                                                                                               | Fires                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `harness:Proxy(binding):Send(command, params)`                                                                                     | `ReceivedFromProxy`, as the proxy would. Pass a device ID as `Proxy`'s second argument when several drivers use the binding |
| `driver:ExecuteCommand(command, params)`                                                                                           | `ExecuteCommand`                                                                                                            |
| `driver:SetProperty(name, value)`                                                                                                  | A property change and `OnPropertyChanged`                                                                                   |
| `driver:UIRequest(command, params)`                                                                                                | `UIRequest`                                                                                                                 |
| `driver:TestCondition(name, params)`                                                                                               | `TestCondition`                                                                                                             |
| `harness:SetDeviceVariable(device, id, value)`, `harness:FireDeviceEvent(device, id)`, `harness:FireSystemEvent(id, device, data)` | What the driver subscribed to with the variable and event listeners                                                         |
| `harness:FireScheduleEntry(device, entry)`                                                                                         | An enabled schedule entry                                                                                                   |

## Playing what the driver talks to

| Call                                                               | Plays                                                                                                                                                                                 |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `harness:Http():Respond(match, response)`, `:Fail(match, failure)` | Answers or fails one matching web request. `match` is a URL, `{ url =, method = }` or a function; `response` has `code`, `headers`, `body` or `chunks`, and a `delay` in milliseconds |
| `harness:Network(binding, port)`                                   | A network binding: `:Connect()`, `:Disconnect()`, `:Send(data)` into the driver, `:Received()` for what the driver sent                                                               |
| `harness:TCPClient(host, port)`, `harness:TCPServer(port)`         | Raw TCP peers: `:Connect()`, `:Accept()`, `:Refuse()`, `:Send(data)`, `:Drop()`, `:Received()`                                                                                        |
| `harness:Serial(binding)`                                          | A serial port: `:Send(data)` into the driver, `:Received()` for what the driver sent                                                                                                  |
| `harness:MQTT(clientId)`                                           | A broker: `:Connect()` to accept or refuse, `:Send(topic, payload)`, `:Drop()`, `:Received()` and `:Subscriptions()`                                                                  |
| `harness:Ping():Respond(endpoint, success)`                        | Answers a ping                                                                                                                                                                        |
| `harness:Pending()`                                                | Requests and connections still waiting for an answer                                                                                                                                  |

## Time and state

| Call                                                                                        | Does                                                                                  |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `harness:AdvanceClock(ms)`                                                                  | Moves time on, firing timers that come due and delivering delayed replies             |
| `harness:SetDateTime(time)`                                                                 | Moves the time of day without firing timers                                           |
| `harness:Timers()`                                                                          | The timers still pending                                                              |
| `harness:SaveState()`                                                                       | Saves `PersistData` and properties, as the controller does from time to time          |
| `harness:RestartHost()`                                                                     | Reloads every driver as a controller restart does, from the last save                 |
| `driver:Update(options)`                                                                    | Reloads the driver as an update does. `options` can name new `driver` and `xml` files |
| `driver:Remove()`                                                                           | Removes the driver from the project                                                   |
| `harness:Bind(provider, output, consumer, input, class)`, `harness:Unbind(consumer, input)` | Makes or breaks a connection                                                          |

## Checking what happened

| Call                                                              | Returns                                                                     |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `proxy:ReceivedCommands()`, `proxy:Received()`                    | The notifications the driver sent its proxy: names only, or with parameters |
| `driver:Calls()`                                                  | Every `C4:` call the driver made, with its arguments and time               |
| `driver:Logs(level)`, `driver:Errors()`                           | What the driver logged, and the errors raised in its callbacks              |
| `driver:Properties()`, `driver:Persisted()`, `driver:Variables()` | Its current properties, saved values and variables                          |
| `driver:Events()`, `driver:UIWrites()`                            | The events it fired and the data it sent to navigators                      |
| `harness:Http():Requests()`                                       | Every web request the driver made                                           |

## Errors a test expects

An error that escapes one of the driver's callbacks fails the test. When the
test means to cause one, call `driver:ExpectError(pattern)` before it and
`driver:Verify()` at the end, which fails if the error never came.
