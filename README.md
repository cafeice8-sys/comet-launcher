# Comet Launcher

รันเชอร์ Minecraft 1.20.4 (Fabric) ของเซิร์ฟเวอร์ Comet MC กดปุ่มเดียว ระบบจะโหลด Java, Fabric และมอดที่แอดมินใส่ไว้ให้ครบ แล้วเปิดเกมเข้าเซิร์ฟเวอร์ให้เลย

## ดาวน์โหลด (สำหรับผู้เล่น)

**[ดาวน์โหลด Comet-Launcher-Setup.exe](https://github.com/cafeice8-sys/comet-launcher/releases/latest/download/Comet-Launcher-Setup.exe)**

1. ดับเบิลคลิกไฟล์ที่โหลดมา ระบบติดตั้งให้เองและสร้างไอคอนบนเดสก์ท็อป
2. ถ้าขึ้นหน้าจอสีฟ้า "Windows protected your PC" ให้กด **More info** แล้วกด **Run anyway** (ขึ้นเพราะโปรแกรมยังไม่ได้ซื้อใบรับรอง)
3. เปิด Comet Launcher, กด **เข้าสู่ระบบ Microsoft** (ต้องมี Minecraft: Java Edition) แล้วกด **เข้าเล่นเกม**
4. ครั้งแรกจะโหลด Java และไฟล์เกมประมาณ 500 MB อาจใช้เวลาหลายนาที

**ถอนการติดตั้ง:** Settings > Apps > Installed apps > Comet Launcher > Uninstall (ไฟล์เกมและมอดถูกลบไปด้วย)

## ใส่มอด (สำหรับแอดมิน)

ลากไฟล์ `.jar` ไปวางในโฟลเดอร์บน GitHub แล้วกด **Commit changes** ผู้เล่นทุกคนจะได้มอดเมื่อกดเข้าเล่นครั้งถัดไป

| ต้องการ | ลากไฟล์ไปที่ |
| --- | --- |
| มอดบังคับ (ทุกคนต้องมี) | [modpack/mods](https://github.com/cafeice8-sys/comet-launcher/upload/main/modpack/mods) |
| มอดเสริม (ผู้เล่นเปิด/ปิดเองได้) | [modpack/mods/optional](https://github.com/cafeice8-sys/comet-launcher/upload/main/modpack/mods/optional) |

- **ลบมอด:** เปิดไฟล์ใน [modpack/mods](https://github.com/cafeice8-sys/comet-launcher/tree/main/modpack/mods) แล้วกดไอคอนถังขยะ รันเชอร์ของผู้เล่นจะลบไฟล์นั้นออกเอง
- **อัปเดตมอด:** ลบไฟล์เวอร์ชันเก่า แล้วลากเวอร์ชันใหม่ไปวาง
- มอดต้องเป็น **Fabric สำหรับ 1.20.4** และหลายมอดต้องใช้ **Fabric API** ด้วย อย่าลืมใส่
- GitHub รับไฟล์ที่ลากวางได้ไม่เกิน 25 MB ต่อไฟล์

แก้ข่าวหน้าแรก, IP เซิร์ฟเวอร์, ลิงก์ Discord และลิงก์หน้าสมาชิกได้ที่ [modpack/manifest.json](modpack/manifest.json)

## ออกเวอร์ชันใหม่ของตัวรันเชอร์

แก้เลข `version` ใน `package.json` แล้ว commit ระบบ GitHub Actions จะสร้างไฟล์ติดตั้งใหม่ให้เองในหน้า Releases (ใช้เวลาประมาณ 5–10 นาที)
