# Test cases: tương tác với Grid (2026-12-20)

Kết quả mong đợi lấy từ `docs/API.md` (số mục ghi trong ngoặc). Ca nào hợp đồng chưa quy định thì ghi **cần chốt**.

## Cách đọc

**Trạng thái** là kết quả trên bản đang chạy ở `localhost:3000` (checkout `D:\projects\gridly`, package `dist` trước khi sửa mục 1–7 của `docs/ui-review-2026-12-20.md`):

| Ký hiệu | Nghĩa |
|---|---|
| Đạt | Đã chạy trên trang, đúng mong đợi |
| **Lỗi** | Đã chạy trên trang, sai mong đợi |
| **Cần chốt** | Đã chạy trên trang, hành vi gây hại hoặc khó hiểu nhưng hợp đồng cho phép hoặc không nói tới |
| Có test | Chưa chạy trên trang, đã có test trong `packages/react/src/components/Grid.*.test.tsx` |
| Chưa chạy | Chưa có kết quả |

Các ca đã chạy dùng sự kiện JavaScript bắn thẳng vào phần tử và clipboard giả lập. Cách này kiểm tra được logic, **không** kiểm tra được DOM focus. Ca có dấu ⌨ phải chạy bằng chuột và phím thật (hoặc Playwright).

**Trang thử**
- `/playground`: 8 dòng `m1`–`m8`, cột Name, Team, Score, Status; inspector hiện active cell, selection, sorting, filters. Bấm "Reset demo" trước mỗi ca.
- `/demo`: 10.000 dòng. Name, Email, Age không `editable`; Status dùng editor Select. Tải lại trang trước mỗi ca.

> Cập nhật 2026-12-20: `/demo` đã gộp vào `/playground`, nay là một bảng 10.000 dòng `p1`–`p10000` (Name, Email, Score, Team, Status; chỉ Email không `editable`). Dữ liệu và kết quả trong các ca bên dưới là của hai trang cũ.

**Ưu tiên**: P0 mất dữ liệu hoặc hỏng chức năng chính · P1 luồng thường dùng · P2 ca biên.

## 1. Active cell và DOM focus

| ID | Ưu tiên | Bước | Mong đợi | Trạng thái |
|---|---|---|---|---|
| FOC-01 | P1 | Click "Jon Bell" | Ô có `gridly-cell-active`, `tabindex="0"`, `aria-current="true"`; inspector `m2 / name` (§15) | Có test |
| FOC-02 ⌨ | P0 | Click một ô, đọc `document.activeElement` | Là `<td>` vừa click | **Lỗi**: focus ở `BODY` (theo ui-review) |
| FOC-03 ⌨ | P0 | Click một ô, bấm ArrowDown 3 lần liên tiếp | Active xuống 3 dòng, focus theo ô, trang không cuộn | **Lỗi** (theo ui-review) |
| FOC-04 ⌨ | P0 | Tải trang, chỉ bấm Tab để vào grid | Một ô dữ liệu nhận được focus | **Lỗi**: 0 ô có `tabindex` |
| FOC-05 ⌨ | P1 | Active một ô, bấm Tab rồi Shift+Tab | Focus rời grid rồi quay lại, không bị kẹt (§17) | Chưa chạy |
| FOC-06 | P1 | Active `m1`, sort Name | Active vẫn ở `m1` tại vị trí mới (§15) | Có test |
| FOC-07 | P1 | Grid uncontrolled: active một ô, lọc để dòng đó biến mất | Active về `null`, gọi `onActiveCellChange(null)` (§15) | Có test |
| FOC-08 | P2 | `/playground` (controlled): active `m1 / name`, lọc "JON", xóa lọc | Khi lọc không ô nào active, prop giữ nguyên; xóa lọc thì `m1` active lại (§26) | Đạt (phần prop) |
| FOC-09 ⌨ | P1 | Consumer đổi `activeCell` từ nút ngoài grid | Ô được tô active, focus vẫn ở nút | Chưa chạy |

## 2. Điều hướng bàn phím

| ID | Ưu tiên | Bước | Mong đợi | Trạng thái |
|---|---|---|---|---|
| KEY-01 | P1 | Đủ 4 phím mũi tên từ ô giữa | Di chuyển đúng một ô theo thứ tự đang hiển thị (§17) | Có test |
| KEY-02 | P1 | Mũi tên ở 4 góc | Dừng ở mép, không vòng lại | Có test (dòng đầu, dòng cuối) |
| KEY-03 | P1 | Chưa có active, bấm mũi tên hoặc Enter | Active ô đầu tiên | Có test (mũi tên) |
| KEY-04 | P1 | Enter trên ô active | Xuống một dòng, không mở editor | Có test |
| KEY-05 | P1 | Escape | Xóa active và selection | Có test |
| KEY-06 | P1 | Sort Name, rồi ArrowDown từ `m1` | Tới dòng kế tiếp theo thứ tự đã sort (Noor Haddad, `m5`) | Đạt |
| KEY-07 | P0 | `/demo`: active dòng đầu, ArrowDown 30 lần | Ô active luôn nhìn thấy, grid cuộn theo | **Lỗi**: `scrollTop` vẫn 0, ô active không còn trong DOM |
| KEY-08 | P1 | Focus header "Name", bấm Enter | Chỉ đổi sort (§22) | **Lỗi**: còn làm active cell nhảy; chưa có active thì active luôn `m1 / name` |
| KEY-09 | P1 | Focus header, bấm ArrowDown | Không đổi active cell ngoài ý muốn | **Cần chốt**: active cell vẫn di chuyển |
| KEY-10 | P1 | Mũi tên, Enter, Escape khi con trỏ ở ô lọc | Grid không phản ứng (§17) | Chưa chạy |
| KEY-11 ⌨ | P1 | Gõ tiếng Việt bằng IME trong ô lọc và editor | Phím lúc đang ghép chữ không kích hoạt grid | Có test (mũi tên) |

## 3. Chọn ô

| ID | Ưu tiên | Bước | Mong đợi | Trạng thái |
|---|---|---|---|---|
| SEL-01 | P1 | Kéo từ `m2/name` tới `m3/team` | Chọn 4 ô (§16) | Đạt |
| SEL-02 | P1 | Kéo ngược từ `m3/team` về `m2/name` | Cùng 4 ô, copy ra cùng thứ tự | Đạt |
| SEL-03 | P1 | Click `m1/name`, Shift+click `m3/team` | Anchor giữ ở `m1/name`, vùng 3×2 | Đạt |
| SEL-04 | P1 | Click `m1/name`, Ctrl+click `m3/team` | Hai vùng rời nhau | Đạt |
| SEL-05 | P2 | Chọn `m1/name`→`m3/team`, Ctrl+click `m2/name` | Chỉ bỏ chọn ô đó | Đạt |
| SEL-06 | P1 | Shift+mũi tên | Mở rộng vùng, anchor giữ nguyên | Có test |
| SEL-07 | P1 | Click `m1`, ArrowDown 2 lần, Shift+ArrowRight | Vùng mở rộng từ ô active `m3` như spreadsheet | **Cần chốt**: mở rộng từ `m1`, cách xa ô active |
| SEL-08 | P2 | Nhấn giữ trong grid, kéo ra ngoài, thả, rê chuột lại vào grid | Việc kéo đã kết thúc, vùng không đổi | Chưa chạy |
| SEL-09 | P1 | Chọn vùng, sort | Hai góc vẫn gắn với ID dòng | Có test |
| SEL-10 | P2 | Nhấn giữ, kéo xuống dưới mép `/demo` | Không lỗi, ghi lại có tự cuộn hay không | Chưa chạy |
| SEL-11 | P1 | Sửa một ô khi đang có vùng chọn | Selection reset do `data` đổi (§16) | Đạt |

## 4. Sửa ô

| ID | Ưu tiên | Bước | Mong đợi | Trạng thái |
|---|---|---|---|---|
| EDT-01 | P1 | Double-click `m1/name` | Đúng một editor, input có focus (§18) | Đạt |
| EDT-02 | P1 | Double-click Name ở `/demo` | Không mở editor | Có test |
| EDT-03 | P0 | Sửa thành "Ann", Enter | Ô đổi, editor đóng, các dòng khác nguyên vẹn | Đạt |
| EDT-04 | P1 | Nhập "A", Enter | Editor còn mở, `role="alert"` "Name must be at least 2 characters", dữ liệu không đổi (§19) | Đạt |
| EDT-05 | P1 | Gõ tiếp sau EDT-04 | Lỗi biến mất | Đạt |
| EDT-06 | P1 | Escape | Giữ giá trị cũ | Có test |
| EDT-07 ⌨ | P1 | Sửa rồi bấm Tab, hoặc click ô khác | Hủy, giữ giá trị cũ (§18) | Có test (blur) |
| EDT-08 | P1 | Score: nhập `-1.5`, Enter | Lưu số `-1.5` | Đạt |
| EDT-09 | P1 | Score: xóa trắng, Enter | Bị từ chối, editor còn mở (§19) | Đạt. Câu báo lỗi là nguyên văn của Zod, nên viết lại |
| EDT-10 ⌨ | P0 | Commit hoặc hủy editor, rồi bấm mũi tên | Focus về ô vừa sửa, phím chạy ngay | **Lỗi**: focus rơi về `BODY` |
| EDT-11 | P1 | Status: double-click, chọn giá trị khác | Lưu và đóng (§25) | Chưa chạy |
| EDT-12 ⌨ | P1 | Status: mở editor, bấm Escape hoặc click ô khác | Thoát được mà không đổi giá trị | **Lỗi ở playground**: editor vẫn mở, còn sau cả "Reset demo". Theo §25 custom editor phải tự gọi `cancel`; demo không gọi |
| EDT-13 ⌨ | P2 | Status: chọn lại đúng giá trị hiện tại | Editor đóng | Chưa chạy |
| EDT-14 | P1 | Mở editor khi grid đang sort hoặc lọc, commit | Đúng dòng theo ID được sửa, kể cả khi dòng đổi chỗ | Chưa chạy |
| EDT-15 | P2 | `/demo`: mở editor Status, cuộn xa rồi cuộn về | Không lỗi, không sửa nhầm dòng | Chưa chạy |
| EDT-16 | P1 | Không truyền `onDataChange`, commit | Editor đóng, dữ liệu không đổi, không lỗi (§18) | Chưa chạy |

## 5. Copy và cut

| ID | Ưu tiên | Bước | Mong đợi | Trạng thái |
|---|---|---|---|---|
| CPY-01 | P0 | Chọn `m2/name`→`m3/team`, Ctrl+C | `Jon Bell⇥Platform⏎Priya Shah⇥Data` (§20) | Đạt |
| CPY-02 ⌨ | P0 | Như CPY-01, kéo chuột và bấm phím thật | Clipboard nhận đúng nội dung | **Lỗi**: phím không tới grid (session UI đã xác nhận) |
| CPY-03 | P2 | Hai vùng rời nhau, Ctrl+C | Cách nhau một dòng trống | Đạt |
| CPY-04 | P1 | Không chọn gì, Ctrl+C | Không làm gì | Có test |
| CPY-05 | P1 | Bật Caps Lock, Ctrl+C / X / V | Chạy như bình thường | **Lỗi** với Ctrl+C: `event.key` là `"C"`, code chỉ so với `"c"`. X và V cùng kiểu so sánh, chưa chạy |
| CPY-06 | P1 | Chọn chữ trong ô lọc, Ctrl+C | Copy chữ trong ô lọc, không phải vùng chọn | Chưa chạy |
| CPY-07 | P2 | Ô chứa tab, xuống dòng, dấu `"`; copy rồi paste lại | Giá trị không đổi (§12) | Chưa chạy |
| CUT-01 | P0 | Chọn `m1/name`→`m2/status`, Ctrl+X | Clipboard đủ 2×4, ô thành rỗng, selection reset, một lần `onDataChange` (§20) | Đạt (chưa đếm số lần gọi) |
| CUT-02 | P0 | Từ chối quyền clipboard, Ctrl+X | Không xóa gì, có `role="alert"`, tự mất sau 3 giây | Có test |
| CUT-03 | P0 | `/demo`: chọn ô Name (không `editable`), Ctrl+X | Ô không `editable` không bị xóa | **Cần chốt**: ô bị xóa trắng |
| CUT-04 | P0 | Cut ô Score hoặc Status | Không để lại giá trị sai kiểu hoặc sai validate | **Cần chốt**: ghi `""`, đúng §20 nhưng vi phạm validate của chính cột |

## 6. Paste

| ID | Ưu tiên | Bước | Mong đợi | Trạng thái |
|---|---|---|---|---|
| PST-01 | P0 | Active một ô, paste ma trận 2×2 | Ghi đúng 4 ô từ ô active, một lần `onDataChange` (§21) | Có test |
| PST-02 | P0 | Paste `Al⇥T⇥12⇥bogus` vào `m1/name` | Từ chối toàn bộ, báo "Paste rejected: Choose active, pending or paused", không ô nào đổi | Đạt |
| PST-03 | P1 | Active `m8/status`, paste 2×2 | Cắt ở mép, không thêm dòng | Đạt |
| PST-04 | P0 | Kéo chọn `m2/name`→`m3/team` (chưa active ô nào), paste `X1⇥Y1` | Ghi vào góc trên trái vùng chọn (`m2`) | **Cần chốt**: ghi đè `m1`. Đúng câu chữ §21, nhưng sửa nhầm dữ liệu ngoài vùng chọn mà không báo |
| PST-05 | P0 | `/demo`: active ô Name, paste `HACK⇥mail⇥abc` | Cột không `editable` không bị ghi | **Cần chốt**: ghi đè cả Name, Email, Age |
| PST-06 | P0 | `/demo`: paste `abc` vào Age (giá trị số, không khai báo `editor`) | Từ chối | **Lỗi**: lưu chuỗi `"abc"`. Editor suy ra kiểu số từ giá trị, paste mặc định là `text` |
| PST-07 | P1 | Paste một dấu cách vào Score | Từ chối như ô rỗng | **Lỗi**: lưu `0` (`Number(" ")`) |
| PST-08 | P2 | Clipboard rỗng | Không làm gì, không báo lỗi | Đạt |
| PST-09 | P1 | Dán vùng copy từ Excel hoặc Sheets (CRLF, dòng trống cuối) | Đúng số dòng, không thừa dòng trống | Chưa chạy |
| PST-10 | P1 | Paste 3 dòng khi đang sort hoặc lọc | Ghi theo thứ tự đang hiển thị, dòng ẩn không đổi | Chưa chạy |
| PST-11 | P1 | `/playground`: active `m1`, lọc "JON", paste | Không sửa gì, báo "Paste anchor is not visible" | Chưa chạy |
| PST-12 | P1 | Từ chối quyền đọc clipboard, paste | Báo "Clipboard paste failed", dữ liệu không đổi | Chưa chạy |
| PST-13 | P2 | Đổi `data` trong lúc `readText()` còn chờ | Không ghi đè dữ liệu mới bằng bản cũ | Chưa chạy |

## 7. Sort và lọc

| ID | Ưu tiên | Bước | Mong đợi | Trạng thái |
|---|---|---|---|---|
| SRT-01 | P1 | Click header Name 3 lần | tăng → giảm → bỏ sort | Đạt |
| SRT-02 | P2 | Click header Score 3 lần | Cột số: giảm → tăng → bỏ sort (mặc định của TanStack) | Đạt |
| SRT-03 | P2 | Click Name, Shift+click Score | Chỉ sort theo Score (chưa hỗ trợ nhiều cột) | Đạt |
| SRT-04 | P1 | Sort rồi nhìn header | Có dấu hiệu hướng sort; `aria-sort` nằm trên `<th>` | **Lỗi** (theo ui-review) |
| SRT-05 | P1 | Space trên header | Đổi sort, trang không cuộn | Chưa chạy |
| SRT-06 | P1 | Sort `/demo` | Nhanh, DOM chỉ có vài chục dòng | Có test (số dòng) |
| FLT-01 | P1 | Lọc Name "JON" | Còn "Jon Bell", không phân biệt hoa thường | Đạt |
| FLT-02 | P1 | Xóa ô lọc | Đủ 8 dòng, filters về None | Đạt |
| FLT-03 | P1 | Lọc Name và Team cùng lúc | Chỉ còn dòng khớp cả hai | Chưa chạy |
| FLT-04 | P1 | Lọc "zzz" | Có thông báo không có kết quả, header và ô lọc vẫn dùng được | **Lỗi**: thân bảng trắng |
| FLT-05 | P1 | `/demo`: cuộn xuống dòng 5.000 rồi lọc còn vài dòng | Kết quả nhìn thấy ngay, không có vùng trắng | Chưa chạy |

## 8. Cuộn và virtualization (`/demo`)

| ID | Ưu tiên | Bước | Mong đợi | Trạng thái |
|---|---|---|---|---|
| VIR-01 | P1 | Cuộn tới khoảng dòng 300 | Đúng dữ liệu, số `<tr>` khoảng 20 | Đạt (22 dòng) |
| VIR-02 | P1 | Cuộn sâu, nhìn header | Header đứng yên, vẫn sort và lọc được | **Lỗi** (theo ui-review) |
| VIR-03 | P1 | Chọn vùng, cuộn xa, cuộn về | Active và selection vẫn đúng ô | Chưa chạy |
| VIR-04 ⌨ | P1 | Active một ô, cuộn chuột để ô ra khỏi DOM, bấm mũi tên | Phím vẫn chạy, grid cuộn về ô active | Chưa chạy |
| VIR-05 | P1 | Cuộn nhanh tới cuối | Thấy "User 9999", không có khoảng trắng kéo dài | Chưa chạy |

## 9. Hành vi mới của đợt sửa mục 1–7

Chỉ áp dụng khi thay đổi tương ứng đã vào bản đang thử.

| ID | Ưu tiên | Bước | Mong đợi |
|---|---|---|---|
| NEW-01 ⌨ | P0 | Chỉ bàn phím: Tab vào grid, mũi tên, F2, sửa, Enter | Lưu được, focus quay về ô |
| NEW-02 ⌨ | P1 | F2 trên cột không `editable` | Không mở editor, không mất focus |
| NEW-03 ⌨ | P1 | ArrowUp lên dòng bị header sticky che | Grid cuộn để ô active không nằm dưới header |
| NEW-04 | P1 | Mở editor, nhập sai | Input có viền focus, chuyển sang viền đỏ khi lỗi |
| NEW-05 ⌨ | P1 | Đang gõ ở ô lọc làm active cell đổi | Con trỏ vẫn ở ô lọc |

## Việc cần chốt trước khi viết test tự động

1. **Paste và cut có tôn trọng `editable` không?** (CUT-03, PST-05). Đề xuất: có.
2. **Paste khi có vùng chọn nhưng chưa có active cell thì bắt đầu ở đâu?** (PST-04). Đề xuất: góc trên trái vùng chọn; cách khác là cho thao tác kéo đặt active cell ở anchor.
3. **Cut có được để lại giá trị không hợp lệ không?** (CUT-04). §20 hiện cho phép.
4. **Shift+mũi tên bắt đầu từ ô active hay từ vùng chọn cũ?** (SEL-07). Đề xuất: ô active.

Undo/redo chưa có ca nào: `Grid` chưa nối với `TransactionHistory`, nên Ctrl+Z hiện không làm gì trong grid.
