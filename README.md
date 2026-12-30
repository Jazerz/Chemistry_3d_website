# Crystal Lab

ห้องเรียนผลึกสามมิติสำหรับบทที่ 5 ของแข็ง ครอบคลุมหัวข้อ 5.2, 5.4, 5.5 และ 5.6 ตามเอกสารเรียน รูปทรงและตำแหน่งอนุภาคสร้างจากเวกเตอร์แลตทิซและพิกัดเศษส่วนโดยตรง

## เปิดใช้งาน

ใช้ Node.js 22.12 ขึ้นไป

```sh
npm ci
npm run dev
```

เปิด [http://127.0.0.1:5173](http://127.0.0.1:5173) ลากเพื่อหมุน เลื่อนเมาส์เพื่อซูม และลากด้วยปุ่มขวาเพื่อเลื่อนกล้อง บนหน้าจอสัมผัสใช้สองนิ้วเพื่อซูมหรือเลื่อนกล้อง กดที่มุมหรืออนุภาคเพื่อดูรายละเอียด

```sh
npm test
npm run build
npm run preview
```

ไฟล์พร้อมเผยแพร่อยู่ใน `dist/` เว็บไซต์ใช้ WebGL 2 และเก็บความคืบหน้าไว้ใน localStorage ของเบราว์เซอร์

การทดสอบผ่านเบราว์เซอร์ใช้ `npx playwright install chromium` จากนั้นเรียก `npm run test:e2e`

## แบบจำลองและแหล่งอ้างอิง

- เอกสารในโฟลเดอร์ `source/` หน้า 138–157 และรายการ `crystal-3d-list.md` ใช้กำหนดเนื้อหา ลำดับบท และหมายเลขหน้าที่แสดงในเว็บไซต์
- อ่านเงื่อนไขแกนและประเภทแลตทิซเพิ่มเติมที่ [IUCr International Tables introduction](https://journals.iucr.org/j/issues/2010/05/02/kk5061/index.html) และ [IUCr nomenclature for crystal families and Bravais lattices](https://www.iucr.org/who-we-are/commissions/commission-on-crystallographic-nomenclature/published-reports/bravais)
- การซ้อนชั้นและสัดส่วน HCP อ้างอิง [IUCr Close-packed structures](https://www.iucr.org/what-we-do/education/pamphlets/close-packed-structures) แบบจำลอง Wurtzite ใช้ค่าพารามิเตอร์อุดมคติและจุดกำเนิดที่ย้ายมาไว้บนแอนไอออน [AFLOW Wurtzite prototype](https://aflowlib.duke.edu/prototype-encyclopedia/AB_hP4_186_b_b-001/)
- แบบจำลอง Fluorite วาง F⁻ ในช่องทรงสี่หน้าของโครงข่าย Ca²⁺ แบบ FCC ตามรูปหน้า 156–157 และพิกัด 8c [AFLOW Fluorite prototype](https://aflow.org/p/8VXQ/)
- รัศมีไอออนที่แสดงมีไว้เพื่ออ่านตำแหน่งในแบบจำลองได้ง่าย ค่าอัตราส่วนรัศมีในบทช่องแทรกใช้เรขาคณิตทรงกลมแข็ง การเติมช่องแบบบางส่วนเป็นตัวอย่างเชิงคาบสำหรับอธิบายสัดส่วนและสูตรอย่างง่าย

