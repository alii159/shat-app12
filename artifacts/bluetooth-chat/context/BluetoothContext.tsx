/**
 * BluetoothContext — Real BLE chat using react-native-ble-plx
 *
 * BLE Protocol: Nordic UART Service (NUS)
 *   Service UUID : 6E400001-B5A3-F393-E0A9-E50E24DCCA9E
 *   RX Char UUID : 6E400002-B5A3-F393-E0A9-E50E24DCCA9E  (write → send msg)
 *   TX Char UUID : 6E400003-B5A3-F393-E0A9-E50E24DCCA9E  (notify → receive msg)
 *
 * Demo Mode is activated automatically when:
 *   - Running in Expo Go (real BLE not available)
 *   - BLE not supported on the device
 *
 * For real BLE, build APK via: eas build --platform android --profile preview
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Alert, Platform } from "react-native";

// --- BLE Types (safe import) ---
let BleManager: any = null;
let BleDevice: any = null;
let State: any = null;

try {
  const ble = require("react-native-ble-plx");
  BleManager = ble.BleManager;
  State = ble.State;
} catch {
  // Running in Expo Go — will use demo mode
}

const NUS_SERVICE = "6E400001-B5A3-F393-E0A9-E50E24DCCA9E";
const NUS_RX_CHAR = "6E400002-B5A3-F393-E0A9-E50E24DCCA9E"; // write (send)
const NUS_TX_CHAR = "6E400003-B5A3-F393-E0A9-E50E24DCCA9E"; // notify (receive)

// -----------------------------------------------------------------------
// Public types
// -----------------------------------------------------------------------
export interface BluetoothDevice {
  id: string;
  name: string;
  rssi: number;
  connected: boolean;
  lastSeen: number;
  _native?: any; // raw ble-plx Device, not serialised
}

export interface Message {
  id: string;
  deviceId: string;
  text: string;
  sent: boolean;
  timestamp: number;
  status: "sending" | "sent" | "read";
}

interface BluetoothContextType {
  isScanning: boolean;
  isDemoMode: boolean;
  bleState: string;
  devices: BluetoothDevice[];
  messages: Record<string, Message[]>;
  connectedDevice: BluetoothDevice | null;
  startScan: () => void;
  stopScan: () => void;
  connectDevice: (device: BluetoothDevice) => Promise<void>;
  disconnectDevice: () => void;
  sendMessage: (deviceId: string, text: string) => void;
  clearMessages: (deviceId: string) => void;
}

// -----------------------------------------------------------------------
// Demo data
// -----------------------------------------------------------------------
const DEMO_DEVICES: BluetoothDevice[] = [
  { id: "demo-001", name: "Ahmed's iPhone", rssi: -55, connected: false, lastSeen: Date.now() },
  { id: "demo-002", name: "Sara's Samsung", rssi: -70, connected: false, lastSeen: Date.now() },
  { id: "demo-003", name: "Mohamed's Phone", rssi: -62, connected: false, lastSeen: Date.now() },
  { id: "demo-004", name: "Fatima's Pixel", rssi: -80, connected: false, lastSeen: Date.now() },
];

const DEMO_REPLIES = [
  "السلام عليكم!",
  "كيف حالك؟",
  "تمام، الحمد لله",
  "ما شاء الله 😊",
  "إن شاء الله نشوفك قريب",
  "أوكي، تمام",
  "جميل جداً!",
  "خير إن شاء الله",
  "أنا بخير، وأنت؟",
  "وصلت الرسالة 👍",
];

const MESSAGES_KEY = "bt_messages_v2";

// -----------------------------------------------------------------------
// Context
// -----------------------------------------------------------------------
const BluetoothContext = createContext<BluetoothContextType | null>(null);

export function BluetoothProvider({ children }: { children: React.ReactNode }) {
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [bleState, setBleState] = useState("Unknown");
  const [isScanning, setIsScanning] = useState(false);
  const [devices, setDevices] = useState<BluetoothDevice[]>([]);
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [connectedDevice, setConnectedDevice] = useState<BluetoothDevice | null>(null);

  const managerRef = useRef<any>(null);
  const subscriptionRef = useRef<any>(null);
  const monitorRef = useRef<any>(null);
  const demoTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Load stored messages
  useEffect(() => {
    AsyncStorage.getItem(MESSAGES_KEY).then((raw) => {
      if (raw) {
        try { setMessages(JSON.parse(raw)); } catch {}
      }
    });
  }, []);

  // Initialize BLE manager (native builds only)
  useEffect(() => {
    if (!BleManager || Platform.OS === "web") {
      setIsDemoMode(true);
      setBleState("Demo");
      return;
    }

    try {
      const manager = new BleManager();
      managerRef.current = manager;

      const sub = manager.onStateChange((state: string) => {
        setBleState(state);
        if (state === "PoweredOn") {
          setIsDemoMode(false);
        } else {
          setIsDemoMode(true);
        }
      }, true);
      subscriptionRef.current = sub;
    } catch {
      setIsDemoMode(true);
      setBleState("Demo");
    }

    return () => {
      subscriptionRef.current?.remove();
      monitorRef.current?.remove();
      managerRef.current?.destroy();
    };
  }, []);

  const saveMessages = useCallback((msgs: Record<string, Message[]>) => {
    AsyncStorage.setItem(MESSAGES_KEY, JSON.stringify(msgs));
  }, []);

  // -----------------------------------------------------------------------
  // Real BLE scanning
  // -----------------------------------------------------------------------
  const startRealScan = useCallback(() => {
    const manager = managerRef.current;
    if (!manager) return;

    setDevices([]);
    setIsScanning(true);

    manager.startDeviceScan(
      null,
      { allowDuplicates: false },
      (error: any, device: any) => {
        if (error) {
          console.error("BLE scan error", error);
          setIsScanning(false);
          return;
        }
        if (!device || !device.name) return;

        setDevices((prev) => {
          const exists = prev.find((d) => d.id === device.id);
          if (exists) return prev;
          return [
            ...prev,
            {
              id: device.id,
              name: device.name || device.localName || device.id,
              rssi: device.rssi ?? -90,
              connected: false,
              lastSeen: Date.now(),
              _native: device,
            },
          ];
        });
      }
    );

    setTimeout(() => {
      manager.stopDeviceScan();
      setIsScanning(false);
    }, 10000);
  }, []);

  // -----------------------------------------------------------------------
  // Demo BLE scanning
  // -----------------------------------------------------------------------
  const startDemoScan = useCallback(() => {
    setDevices([]);
    setIsScanning(true);
    demoTimers.current.forEach(clearTimeout);
    demoTimers.current = [];

    DEMO_DEVICES.forEach((device, i) => {
      const t = setTimeout(() => {
        setDevices((prev) => {
          if (prev.find((d) => d.id === device.id)) return prev;
          return [...prev, { ...device, lastSeen: Date.now() }];
        });
      }, (i + 1) * 900);
      demoTimers.current.push(t);
    });

    const stopT = setTimeout(() => setIsScanning(false), 5000);
    demoTimers.current.push(stopT);
  }, []);

  const startScan = useCallback(() => {
    if (isDemoMode) startDemoScan();
    else startRealScan();
  }, [isDemoMode, startDemoScan, startRealScan]);

  const stopScan = useCallback(() => {
    setIsScanning(false);
    managerRef.current?.stopDeviceScan();
    demoTimers.current.forEach(clearTimeout);
  }, []);

  // -----------------------------------------------------------------------
  // Real BLE connect
  // -----------------------------------------------------------------------
  const connectRealDevice = useCallback(async (device: BluetoothDevice) => {
    const manager = managerRef.current;
    if (!manager || !device._native) throw new Error("No BLE manager");

    const connected = await manager.connectToDevice(device.id);
    await connected.discoverAllServicesAndCharacteristics();

    // Monitor incoming messages (TX characteristic, notify)
    monitorRef.current?.remove();
    monitorRef.current = connected.monitorCharacteristicForService(
      NUS_SERVICE,
      NUS_TX_CHAR,
      (error: any, characteristic: any) => {
        if (error || !characteristic?.value) return;
        try {
          const text = atob(characteristic.value);
          const incomingMsg: Message = {
            id: Date.now().toString() + Math.random().toString(36).slice(2, 7),
            deviceId: device.id,
            text,
            sent: false,
            timestamp: Date.now(),
            status: "read",
          };
          setMessages((prev) => {
            const updated = {
              ...prev,
              [device.id]: [...(prev[device.id] || []), incomingMsg],
            };
            saveMessages(updated);
            return updated;
          });
        } catch {}
      }
    );

    setDevices((prev) =>
      prev.map((d) => ({ ...d, connected: d.id === device.id }))
    );
    setConnectedDevice({ ...device, connected: true });
  }, [saveMessages]);

  // -----------------------------------------------------------------------
  // Demo connect
  // -----------------------------------------------------------------------
  const connectDemoDevice = useCallback(async (device: BluetoothDevice) => {
    await new Promise((res) => setTimeout(res, 1200));
    setDevices((prev) =>
      prev.map((d) => ({ ...d, connected: d.id === device.id }))
    );
    setConnectedDevice({ ...device, connected: true });
  }, []);

  const connectDevice = useCallback(
    async (device: BluetoothDevice) => {
      try {
        if (isDemoMode) await connectDemoDevice(device);
        else await connectRealDevice(device);
      } catch (e: any) {
        Alert.alert("خطأ في الاتصال", e?.message || "تعذّر الاتصال بالجهاز");
      }
    },
    [isDemoMode, connectDemoDevice, connectRealDevice]
  );

  const disconnectDevice = useCallback(() => {
    if (!connectedDevice) return;
    monitorRef.current?.remove();
    managerRef.current?.cancelDeviceConnection(connectedDevice.id).catch(() => {});
    setDevices((prev) =>
      prev.map((d) =>
        d.id === connectedDevice.id ? { ...d, connected: false } : d
      )
    );
    setConnectedDevice(null);
  }, [connectedDevice]);

  // -----------------------------------------------------------------------
  // Send message
  // -----------------------------------------------------------------------
  const sendMessage = useCallback(
    (deviceId: string, text: string) => {
      const msgId =
        Date.now().toString() + Math.random().toString(36).slice(2, 7);

      const newMsg: Message = {
        id: msgId,
        deviceId,
        text,
        sent: true,
        timestamp: Date.now(),
        status: "sending",
      };

      setMessages((prev) => {
        const updated = {
          ...prev,
          [deviceId]: [...(prev[deviceId] || []), newMsg],
        };
        saveMessages(updated);
        return updated;
      });

      const markStatus = (status: Message["status"], delay: number) => {
        setTimeout(() => {
          setMessages((prev) => {
            const updated = {
              ...prev,
              [deviceId]: (prev[deviceId] || []).map((m) =>
                m.id === msgId ? { ...m, status } : m
              ),
            };
            saveMessages(updated);
            return updated;
          });
        }, delay);
      };

      if (!isDemoMode && managerRef.current) {
        // Real BLE: write to RX characteristic
        const encoded = btoa(unescape(encodeURIComponent(text)));
        managerRef.current
          .writeCharacteristicWithResponseForDevice(
            deviceId,
            NUS_SERVICE,
            NUS_RX_CHAR,
            encoded
          )
          .then(() => {
            markStatus("sent", 0);
            markStatus("read", 800);
          })
          .catch(() => markStatus("sent", 500));
      } else {
        // Demo: simulate delivery + auto-reply
        markStatus("sent", 600);
        markStatus("read", 1500);
        setTimeout(() => {
          const reply: Message = {
            id: Date.now().toString() + Math.random().toString(36).slice(2, 7),
            deviceId,
            text: DEMO_REPLIES[Math.floor(Math.random() * DEMO_REPLIES.length)],
            sent: false,
            timestamp: Date.now(),
            status: "read",
          };
          setMessages((prev) => {
            const updated = {
              ...prev,
              [deviceId]: [...(prev[deviceId] || []), reply],
            };
            saveMessages(updated);
            return updated;
          });
        }, 1800 + Math.random() * 1500);
      }
    },
    [isDemoMode, saveMessages]
  );

  const clearMessages = useCallback(
    (deviceId: string) => {
      setMessages((prev) => {
        const updated = { ...prev };
        delete updated[deviceId];
        saveMessages(updated);
        return updated;
      });
    },
    [saveMessages]
  );

  return (
    <BluetoothContext.Provider
      value={{
        isScanning,
        isDemoMode,
        bleState,
        devices,
        messages,
        connectedDevice,
        startScan,
        stopScan,
        connectDevice,
        disconnectDevice,
        sendMessage,
        clearMessages,
      }}
    >
      {children}
    </BluetoothContext.Provider>
  );
}

export function useBluetooth() {
  const ctx = useContext(BluetoothContext);
  if (!ctx) throw new Error("useBluetooth must be inside BluetoothProvider");
  return ctx;
}
