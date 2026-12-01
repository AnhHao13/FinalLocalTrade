# API Tra cứu Địa chỉ (Address)

Tra cứu dữ liệu địa chỉ: GHN master data (tỉnh/quận/phường) và Goong Maps autocomplete. Tất cả endpoint đều **công khai** (không cần xác thực).

---

## 11.1 Tìm kiếm địa chỉ (Autocomplete)

|              |                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `GET /address/autocomplete`                                                                                |
| **Xác thực** | Không (công khai)                                                                                          |
| **Mô tả**    | Tìm kiếm gợi ý địa chỉ qua Goong Maps API. Kết quả được cache 5 phút. Yêu cầu Goong API key được cấu hình. |

**Query Parameters**

| Tham số    | Kiểu     | Bắt buộc | Mô tả                                                         |
| ---------- | -------- | -------- | ------------------------------------------------------------- |
| `q`        | `string` | Có       | Từ khóa tìm kiếm (1–200 ký tự)                                |
| `location` | `string` | Không    | Tọa độ ưu tiên kết quả gần đây: `"lat,lng"` (tối đa 50 ký tự) |
| `limit`    | `number` | Không    | Số kết quả tối đa (1–20, mặc định: 10)                        |

**Ví dụ**:

```
GET /address/autocomplete?q=123 Nguyen Hue&location=10.7769,106.7009&limit=5
```

**Phản hồi** `200 OK`

```json
{
  "data": {
    "data": [
      {
        "description": "123 Nguyễn Huệ, Bến Nghé, Quận 1, Hồ Chí Minh, Việt Nam",
        "place_id": "abc123xyz",
        "structured_formatting": {
          "main_text": "123 Nguyễn Huệ",
          "secondary_text": "Bến Nghé, Quận 1, Hồ Chí Minh"
        },
        "compound": {
          "district": "Quận 1",
          "commune": "Bến Nghé",
          "province": "Hồ Chí Minh"
        }
      }
    ]
  }
}
```

**Lưu ý**:

- Nếu Goong API key không được cấu hình, trả về mảng rỗng `[]`.
- Kết quả `ZERO_RESULTS` từ Goong không phải lỗi — trả về mảng rỗng.

---

## 11.2 Chi tiết địa điểm

|              |                                                                               |
| ------------ | ----------------------------------------------------------------------------- |
| **Đường dẫn API** | `GET /address/places/:placeId`                                                |
| **Xác thực** | Không (công khai)                                                             |
| **Mô tả**    | Lấy chi tiết địa điểm theo `place_id` từ Goong API. Kết quả được cache 1 giờ. |

**Path Parameters**

| Tham số   | Kiểu     | Mô tả                                    |
| --------- | -------- | ---------------------------------------- |
| `placeId` | `string` | Goong place_id (từ kết quả autocomplete) |

**Phản hồi** `200 OK`

```json
{
  "data": {
    "data": {
      "place_id": "abc123xyz",
      "formatted_address": "123 Nguyễn Huệ, Bến Nghé, Quận 1, Hồ Chí Minh, Việt Nam",
      "geometry": {
        "location": {
          "lat": 10.7735,
          "lng": 106.7022
        }
      },
      "compound": {
        "district": "Quận 1",
        "commune": "Bến Nghé",
        "province": "Hồ Chí Minh"
      },
      "name": "123 Nguyễn Huệ"
    }
  }
}
```

**Lưu ý**:

- `data` có thể là `null` nếu `placeId` không hợp lệ hoặc Goong API không trả về kết quả.

---

## 11.3 Danh sách tỉnh/thành phố

|              |                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `GET /address/provinces`                                                                          |
| **Xác thực** | Không (công khai)                                                                                 |
| **Mô tả**    | Lấy danh sách tỉnh/thành phố từ GHN master data. Kết quả được cache 24 giờ (dữ liệu ít thay đổi). |

**Phản hồi** `200 OK`

```json
{
  "data": {
    "data": [
      {
        "ProvinceID": 202,
        "ProvinceName": "Hồ Chí Minh",
        "NameExtension": ["HCM", "TP HCM", "Ho Chi Minh"],
        "Code": "79"
      },
      {
        "ProvinceID": 201,
        "ProvinceName": "Hà Nội",
        "NameExtension": ["Ha Noi", "HN"],
        "Code": "01"
      }
    ]
  }
}
```

---

## 11.4 Danh sách quận/huyện theo tỉnh

|              |                                                                 |
| ------------ | --------------------------------------------------------------- |
| **Đường dẫn API** | `GET /address/provinces/:provinceId/districts`                  |
| **Xác thực** | Không (công khai)                                               |
| **Mô tả**    | Lấy danh sách quận/huyện thuộc tỉnh. Kết quả được cache 24 giờ. |

**Path Parameters**

| Tham số      | Kiểu     | Mô tả                               |
| ------------ | -------- | ----------------------------------- |
| `provinceId` | `number` | ID tỉnh/thành phố (số nguyên dương) |

**Phản hồi** `200 OK`

```json
{
  "data": {
    "data": [
      {
        "DistrictID": 1442,
        "ProvinceID": 202,
        "DistrictName": "Quận 1",
        "Code": "760",
        "Type": 1,
        "SupportType": 3,
        "NameExtension": ["Quan 1", "Q1"]
      }
    ]
  }
}
```

---

## 11.5 Danh sách phường/xã theo quận

|              |                                                                |
| ------------ | -------------------------------------------------------------- |
| **Đường dẫn API** | `GET /address/districts/:districtId/wards`                     |
| **Xác thực** | Không (công khai)                                              |
| **Mô tả**    | Lấy danh sách phường/xã thuộc quận. Kết quả được cache 24 giờ. |

**Path Parameters**

| Tham số      | Kiểu     | Mô tả                           |
| ------------ | -------- | ------------------------------- |
| `districtId` | `number` | ID quận/huyện (số nguyên dương) |

**Phản hồi** `200 OK`

```json
{
  "data": {
    "data": [
      {
        "WardCode": "20101",
        "DistrictID": 1442,
        "WardName": "Phường Bến Nghé",
        "NameExtension": ["Ben Nghe"],
        "SupportType": 3
      }
    ]
  }
}
```

---

## Thông tin bổ sung

### Cache Strategy

| Endpoint             | TTL    | Lý do                                |
| -------------------- | ------ | ------------------------------------ |
| GHN tỉnh/quận/phường | 24 giờ | Master data ít thay đổi              |
| Goong autocomplete   | 5 phút | Kết quả thay đổi theo thời gian thực |
| Goong place detail   | 1 giờ  | Thông tin địa điểm ổn định           |

### Goong API

- Goong API key được cấu hình qua biến môi trường `GOONG_API_KEY` (optional).
- Nếu không cấu hình, các endpoint autocomplete và place detail trả về dữ liệu rỗng (không lỗi).
- Document: [https://docs.goong.io](https://docs.goong.io)

### GHN API

- GHN API token bắt buộc: `GHN_API_TOKEN`.
- Document: [https://api.ghn.vn/home/docs/detail](https://api.ghn.vn/home/docs/detail)
