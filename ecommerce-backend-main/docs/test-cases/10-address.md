# Test Cases - Address

## Mục tiêu

- Xác nhận các endpoint tra cứu địa chỉ hoạt động đúng với Goong Maps và GHN.
- Xác nhận behavior cache, validation và fallback khi provider chưa được cấu hình.

## Danh sách test case

### Address Autocomplete

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| ADDR-01 | Tìm kiếm địa chỉ thành công | `GET /address/autocomplete` trả danh sách prediction hợp lệ | Goong API hoạt động bình thường | Query `q=123 Nguyen Hue` | 1) Gọi `GET /address/autocomplete?q=123 Nguyen Hue` 2) Ghi nhận response body | HTTP `200`; `data` là mảng prediction; mỗi item có `description`, `place_id`, `structured_formatting`, `compound` |
| ADDR-02 | Tìm kiếm với location bias | Endpoint hỗ trợ ưu tiên kết quả theo tọa độ | Goong API hoạt động bình thường | Query `q=pho&location=10.7769,106.7009` | 1) Gọi `GET /address/autocomplete?q=pho&location=10.7769,106.7009` | HTTP `200`; kết quả trả về ưu tiên khu vực gần tọa độ đã truyền |
| ADDR-03 | Tìm kiếm với limit | Endpoint giới hạn số lượng kết quả theo tham số `limit` | Goong API hoạt động bình thường | Query `q=nguyen&limit=3` | 1) Gọi `GET /address/autocomplete?q=nguyen&limit=3` | HTTP `200`; `data.length <= 3` |
| ADDR-04 | Tìm kiếm không có kết quả | Endpoint trả mảng rỗng thay vì lỗi khi không có prediction | Goong API hoạt động bình thường | Query `q=xyznonexistentaddr123` | 1) Gọi `GET /address/autocomplete?q=xyznonexistentaddr123` | HTTP `200`; `data = []` |
| ADDR-05 | Tìm kiếm khi Goong chưa cấu hình | Endpoint fallback an toàn khi thiếu `GOONG_API_KEY` | `GOONG_API_KEY` không được cấu hình | Query `q=test` | 1) Gỡ cấu hình `GOONG_API_KEY` 2) Gọi `GET /address/autocomplete?q=test` | HTTP `200`; `data = []` |
| ADDR-06 | Thiếu query `q` | Endpoint phải chặn request thiếu dữ liệu bắt buộc | Không có | Không truyền `q` | 1) Gọi `GET /address/autocomplete` | HTTP `422`; lỗi validation |
| ADDR-07 | Query `q` rỗng | Endpoint phải validate độ dài tối thiểu của `q` | Không có | Query `q=` | 1) Gọi `GET /address/autocomplete?q=` | HTTP `422`; lỗi validation |
| ADDR-08 | `limit` vượt phạm vi cho phép | Endpoint phải chặn `limit` vượt ngưỡng | Không có | Query `q=test&limit=100` | 1) Gọi `GET /address/autocomplete?q=test&limit=100` | HTTP `422`; lỗi validation do `limit` vượt max |
| ADDR-09 | Kết quả autocomplete được cache | Request lặp lại cùng input phải trả kết quả nhất quán | Goong API hoạt động bình thường | Query `q=test` | 1) Gọi `GET /address/autocomplete?q=test` 2) Gọi lại cùng request lần 2 | Cả hai response đều `200`; dữ liệu giống nhau; lần 2 không gọi Goong API trực tiếp |

### Address Place Detail

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| ADDR-10 | Lấy chi tiết địa điểm thành công | `GET /address/places/:placeId` trả đúng place detail | `place_id` hợp lệ lấy từ autocomplete | Path param `placeId=abc123xyz` | 1) Gọi `GET /address/places/abc123xyz` | HTTP `200`; `data` chứa `place_id`, `formatted_address`, `geometry.location`, `compound`, `name` |
| ADDR-11 | Place ID không tồn tại | Endpoint trả `null` khi provider không có dữ liệu | `place_id` không hợp lệ | Path param `placeId=invalid_place_id_xxx` | 1) Gọi `GET /address/places/invalid_place_id_xxx` | HTTP `200`; `data = null` |
| ADDR-12 | Lấy chi tiết khi Goong chưa cấu hình | Endpoint fallback an toàn khi thiếu `GOONG_API_KEY` | `GOONG_API_KEY` không được cấu hình | Path param `placeId=abc123` | 1) Gỡ cấu hình `GOONG_API_KEY` 2) Gọi `GET /address/places/abc123` | HTTP `200`; `data = null` |
| ADDR-13 | Kết quả place detail được cache | Request lặp lại cùng `placeId` phải trả kết quả nhất quán | Place detail hợp lệ tồn tại | Path param `placeId=abc123xyz` | 1) Gọi `GET /address/places/abc123xyz` 2) Gọi lại cùng request lần 2 | Cả hai response đều `200`; dữ liệu giống nhau; lần 2 dùng cache |

### Province APIs

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| ADDR-14 | Lấy danh sách tỉnh thành thành công | `GET /address/provinces` trả đúng master data tỉnh/thành | GHN API hoạt động bình thường | Không có | 1) Gọi `GET /address/provinces` | HTTP `200`; `data` là mảng province; mỗi item có `ProvinceID`, `ProvinceName` |
| ADDR-15 | Danh sách tỉnh thành được cache | Dữ liệu province phải được cache để giảm số lần gọi provider | GHN API hoạt động bình thường | Không có | 1) Gọi `GET /address/provinces` 2) Gọi lại cùng request lần 2 | Cả hai response đều `200`; dữ liệu giống nhau; lần 2 dùng cache |
| ADDR-16 | API tỉnh thành không yêu cầu xác thực | Endpoint công khai không bị auth guard chặn | Không có | Không gửi Bearer token | 1) Gọi `GET /address/provinces` không kèm token | HTTP `200`; endpoint vẫn trả dữ liệu bình thường |

### District APIs

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| ADDR-17 | Lấy danh sách quận huyện thành công | `GET /address/provinces/:provinceId/districts` trả đúng quận/huyện thuộc tỉnh | `provinceId=202` là mã tỉnh hợp lệ | Path param `provinceId=202` | 1) Gọi `GET /address/provinces/202/districts` | HTTP `200`; `data` là mảng district; mỗi item có `DistrictID`, `ProvinceID`, `DistrictName` |
| ADDR-18 | Province ID không tồn tại | Endpoint trả mảng rỗng khi GHN không có dữ liệu | `provinceId` không tồn tại trên GHN | Path param `provinceId=99999` | 1) Gọi `GET /address/provinces/99999/districts` | HTTP `200`; `data = []` |
| ADDR-19 | Province ID không phải số | Endpoint phải chặn param sai kiểu | Không có | Path param `provinceId=abc` | 1) Gọi `GET /address/provinces/abc/districts` | HTTP `422`; lỗi validation |
| ADDR-20 | Province ID âm | Endpoint phải chặn provinceId không hợp lệ | Không có | Path param `provinceId=-1` | 1) Gọi `GET /address/provinces/-1/districts` | HTTP `422`; lỗi validation do yêu cầu số nguyên dương |

### Ward APIs

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| ADDR-21 | Lấy danh sách phường xã thành công | `GET /address/districts/:districtId/wards` trả đúng phường/xã thuộc quận | `districtId=1442` là mã quận hợp lệ | Path param `districtId=1442` | 1) Gọi `GET /address/districts/1442/wards` | HTTP `200`; `data` là mảng ward; mỗi item có `WardCode`, `DistrictID`, `WardName` |
| ADDR-22 | District ID không tồn tại | Endpoint trả mảng rỗng khi GHN không có dữ liệu | `districtId` không tồn tại trên GHN | Path param `districtId=99999` | 1) Gọi `GET /address/districts/99999/wards` | HTTP `200`; `data = []` |
| ADDR-23 | District ID không phải số | Endpoint phải chặn param sai kiểu | Không có | Path param `districtId=abc` | 1) Gọi `GET /address/districts/abc/wards` | HTTP `422`; lỗi validation |
| ADDR-24 | District ID âm | Endpoint phải chặn districtId không hợp lệ | Không có | Path param `districtId=-5` | 1) Gọi `GET /address/districts/-5/wards` | HTTP `422`; lỗi validation do yêu cầu số nguyên dương |

## Ghi chú thực thi

- Ưu tiên chạy nhóm Goong trước, sau đó nhóm GHN.
- Khi kiểm tra cache, nên đồng thời theo dõi log provider hoặc metric tương ứng để xác nhận không gọi ra ngoài lần hai.
- Với case cấu hình thiếu provider, cần khôi phục biến môi trường sau khi kiểm thử.
