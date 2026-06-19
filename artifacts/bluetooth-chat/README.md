# بلوتوث شات 💬

تطبيق محادثة عبر البلوتوث مستوحى من واتساب.

---

## طريقة البناء وتثبيت APK على هاتف Android

### المتطلبات
- حساب مجاني على [expo.dev](https://expo.dev)
- Node.js مثبت على الجهاز

### الخطوات

```bash
# 1. ثبّت EAS CLI
npm install -g eas-cli

# 2. سجّل دخول
eas login

# 3. ابنِ APK (داخل مجلد التطبيق)
eas build --platform android --profile preview
```

بعد 10 دقائق يعطيك Expo رابط تحميل APK مباشر.

---

## البلوتوث الحقيقي — كيف يعمل

يستخدم التطبيق **Nordic UART Service (NUS)** وهو بروتوكول BLE معياري:

| الجانب | UUID |
|--------|------|
| Service | `6E400001-B5A3-F393-E0A9-E50E24DCCA9E` |
| Send (RX) | `6E400002-B5A3-F393-E0A9-E50E24DCCA9E` |
| Receive (TX) | `6E400003-B5A3-F393-E0A9-E50E24DCCA9E` |

### ملاحظة مهمة
- مكتبة `react-native-ble-plx` تدعم دور **Central** (المتصل) فقط
- لجعل جهاز يعمل كـ **Peripheral** (المُعلِن)، يمكن استخدام تطبيق مثل **nRF Connect** من Google Play
- كلا الجهازين يجب أن يشغّلا التطبيق أو أحدهما يعلن عن NUS service

---

## الوضع التجريبي (Demo Mode)

يُفعَّل تلقائياً عند التشغيل في **Expo Go** أو المتصفح.  
يحاكي اكتشاف الأجهزة والمحادثة بشكل كامل.

---

## المكتبات المستخدمة

| المكتبة | الغرض |
|---------|--------|
| `react-native-ble-plx` | البلوتوث الحقيقي |
| `@react-native-async-storage/async-storage` | حفظ الرسائل |
| `expo-haptics` | الاهتزاز عند الإرسال |
| `react-native-keyboard-controller` | إدارة لوحة المفاتيح |
