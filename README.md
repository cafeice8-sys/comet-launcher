# Comet Launcher

รันเชอร์ Minecraft 1.20.1 (Forge) ของเซิร์ฟเวอร์ Comet MC กดปุ่มเดียว ระบบจะโหลด Java, Forge และมอดที่แอดมินใส่ไว้ให้ครบ แล้วเปิดเกมเข้าเซิร์ฟเวอร์ให้เลย

## ดาวน์โหลด (สำหรับผู้เล่น)

**[ดาวน์โหลด Comet-Launcher-Setup.exe](https://github.com/cafeice8-sys/comet-launcher/releases/latest/download/Comet-Launcher-Setup.exe)**

1. ดับเบิลคลิกไฟล์ที่โหลดมา ระบบติดตั้งให้เองและสร้างไอคอนบนเดสก์ท็อป
2. ถ้าขึ้นหน้าจอสีฟ้า "Windows protected your PC" ให้กด **More info** แล้วกด **Run anyway** (ขึ้นเพราะโปรแกรมยังไม่ได้ซื้อใบรับรอง)
3. เปิด Comet Launcher, กด **เข้าสู่ระบบ Microsoft** (ต้องมี Minecraft: Java Edition) แล้วกด **เข้าเล่นเกม**
4. ครั้งแรกจะโหลด Java และไฟล์เกมประมาณ 500 MB อาจใช้เวลาหลายนาที

**ถอนการติดตั้ง:** Settings > Apps > Installed apps > Comet Launcher > Uninstall (ไฟล์เกมและมอดถูกลบไปด้วย)

## มีปัญหา?

ผู้เล่น: กด **ทำไมเข้าไม่ได้** ที่เมนูซ้ายของรันเชอร์ มันจะเช็กบัญชี มอด เซิร์ฟ และเกมรอบล่าสุดให้เอง แล้วบอกวิธีแก้

แอดมิน: เปิดศูนย์ซ่อม

**[cafeice8-sys.github.io/comet-launcher](https://cafeice8-sys.github.io/comet-launcher/)** บอกว่าติดที่ GitHub, รันเชอร์, แพ็ก หรือเซิร์ฟ และย้อนแพ็ก/ปิดมอด/ย้อนรันเชอร์ได้จากมือถือ

ถ้าหน้านั้นเปิดไม่ได้ เจ้าของ repo สั่งหุ่นได้โดยตรง: กดลิงก์ แล้วกด **Create** (ผลตอบกลับในหน้าเดียวกัน)

- [เช็กทั้งหมด](https://github.com/cafeice8-sys/comet-launcher/issues/new?title=%5B%E0%B8%8B%E0%B9%88%E0%B8%AD%E0%B8%A1%5D%20%E0%B9%80%E0%B8%8A%E0%B9%87%E0%B8%81%E0%B8%97%E0%B8%B1%E0%B9%89%E0%B8%87%E0%B8%AB%E0%B8%A1%E0%B8%94)
- [ย้อนแพ็กไปรุ่นก่อนหน้า](https://github.com/cafeice8-sys/comet-launcher/issues/new?title=%5B%E0%B8%8B%E0%B9%88%E0%B8%AD%E0%B8%A1%5D%20%E0%B8%A2%E0%B9%89%E0%B8%AD%E0%B8%99%E0%B9%81%E0%B8%9E%E0%B9%87%E0%B8%81)
- [ลองเปิดเกมจริง](https://github.com/cafeice8-sys/comet-launcher/issues/new?title=%5B%E0%B8%8B%E0%B9%88%E0%B8%AD%E0%B8%A1%5D%20%E0%B8%A5%E0%B8%AD%E0%B8%87%E0%B9%80%E0%B8%9B%E0%B8%B4%E0%B8%94%E0%B9%80%E0%B8%81%E0%B8%A1)
- [สร้างตัวติดตั้งรันเชอร์ใหม่](https://github.com/cafeice8-sys/comet-launcher/issues/new?title=%5B%E0%B8%8B%E0%B9%88%E0%B8%AD%E0%B8%A1%5D%20%E0%B8%AA%E0%B8%A3%E0%B9%89%E0%B8%B2%E0%B8%87%E0%B8%A3%E0%B8%B1%E0%B8%99%E0%B9%80%E0%B8%8A%E0%B8%AD%E0%B8%A3%E0%B9%8C%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88)

พิมพ์หัวข้อเองได้ด้วย: `[ซ่อม] ปิดมอด ชื่อมอด`, `[ซ่อม] เปิดมอด ชื่อมอด`, `[ซ่อม] ย้อนแพ็ก 1.1.140`, `[ซ่อม] ย้อนรันเชอร์ 1.4.11`

## ใส่มอด (สำหรับแอดมิน)

### วิธีที่ 1: ในรันเชอร์ (แนะนำ)

1. เปิด Comet Launcher แล้วกด **มุมมองแอดมิน** มุมขวาบน
2. ครั้งแรกจะให้ใส่ "โทเคน" GitHub ทำตามขั้นตอนในหน้านั้น (ทำครั้งเดียว):
   [สร้างโทเคน](https://github.com/settings/personal-access-tokens/new) > Repository access: **Only select repositories** > **comet-launcher** > Permissions: **Contents = Read and write** > Generate token
3. ลากไฟล์ `.jar` มาวาง สลับมอดบังคับ/เสริม ลบมอด แก้ข่าวหน้าแรก, IP, ลิงก์ Discord ได้ในหน้าเดียว
4. กด **เผยแพร่อัปเดต** ผู้เล่นทุกคนจะได้แพ็กใหม่เมื่อกดเข้าเล่นครั้งถัดไป

### วิธีที่ 2: บนเว็บ GitHub

| ต้องการ | ลากไฟล์ไปที่ |
| --- | --- |
| มอดบังคับ (ทุกคนต้องมี) | [modpack/mods](https://github.com/cafeice8-sys/comet-launcher/upload/main/modpack/mods) |
| มอดเสริม (ผู้เล่นเปิด/ปิดเองได้) | [modpack/mods/optional](https://github.com/cafeice8-sys/comet-launcher/upload/main/modpack/mods/optional) |

- มอดต้องเป็น **Forge สำหรับ 1.20.1**
- ลากวางบนเว็บได้ไม่เกิน 25 MB ต่อไฟล์ ในรันเชอร์ได้ถึง 500 MB (มอดที่เพิ่มผ่านรันเชอร์เก็บไว้ใน Release ชื่อ **modpack-files** ห้ามลบ release นั้น)

## ออกเวอร์ชันใหม่ของตัวรันเชอร์

แก้เลข `version` ใน `package.json` แล้ว commit ระบบ GitHub Actions จะสร้างไฟล์ติดตั้งใหม่ให้เองในหน้า Releases (ใช้เวลาประมาณ 5–10 นาที)
