/**
 * First articles, added as drafts from Admin › Tin tức. Only the ones not there yet are added.
 * Sizes, lead times and shop details come from the catalogue and policy page.
 * Photos in public/assets/blog are CC0 stock (StockSnap, rawpixel, Wikimedia Commons), not the shop's own cakes,
 * except hop-*.jpg (brand photos) and banh-mini-bento.jpg (the webapp's product picture).
 */
import type { BlogPost } from './model';

type Starter = Omit<BlogPost, 'status' | 'highlight' | 'publishedAt' | 'createdAt' | 'updatedAt'>;

export const STARTER_POSTS: Starter[] = [
  {
    slug: 'to-chuc-sinh-nhat-tai-nha',
    title: 'Tổ chức sinh nhật tại nhà: gọn, vui, không đuối',
    excerpt: 'Không cần thuê chỗ hay trang trí kín tường. Một góc chụp ảnh, vài món dễ chia và chiếc bánh đúng ý là đủ thành tiệc.',
    category: 'Tiệc & Sự kiện',
    coverImage: '/assets/blog/tiec-sinh-nhat-tai-nha.jpg',
    coverAlt: 'Bàn tiệc sinh nhật màu xanh với nón giấy, bánh rắc cốm và confetti',
    focusKeyword: 'tổ chức sinh nhật tại nhà',
    seoTitle: 'Tổ chức sinh nhật tại nhà gọn gàng, đủ vui',
    seoDescription: 'Kế hoạch tổ chức sinh nhật tại nhà từ 3 ngày trước đến lúc thổi nến: việc cần làm, cách trang trí một góc nhỏ, chọn món và đặt bánh vừa đủ.',
    author: 'Cake Crush',
    content: `**Tổ chức sinh nhật tại nhà** vui ở chỗ ai cũng thoải mái. Mệt ở chỗ chủ nhà dễ ôm hết việc rồi không kịp ngồi xuống. Chia nhỏ việc ra vài ngày, bạn sẽ có thời gian chơi cùng mọi người.

## Ba ngày trước: chốt người và bánh

- Chốt số khách, hỏi trước ai dị ứng món gì
- Chọn mẫu bánh và gửi yêu cầu. Bánh kem sữa tươi nên đặt trước 1–2 ngày
- Chọn một màu chủ đạo, lấy luôn màu của chiếc bánh cho dễ phối

Chưa biết chọn cỡ nào thì xem [bảng size bánh theo số người](/tin-tuc/size-banh-sinh-nhat-theo-so-nguoi).

## Một ngày trước: trang trí một góc thôi

Bạn không cần trang trí cả căn nhà. Chọn một bức tường trống gần cửa sổ, kê chiếc bàn nhỏ, trải khăn và treo vài quả bóng. Mọi người sẽ tự kéo về đó chụp ảnh.

Vài món nhỏ mà lên hình rất vui:

- Nón giấy, kính sinh nhật
- Nến xoắn hoặc nến số
- Hoa tươi cắm trong ly thủy tinh
- Confetti giấy rắc quanh đế bánh, nhớ đừng rắc lên mặt bánh

> Dọn ngăn mát tủ lạnh từ hôm trước. Đây là việc hay bị quên nhất!

## Chọn món dễ chia

Ưu tiên món cầm tay hoặc chia phần sẵn để không phải rửa nhiều chén dĩa. Thêm một món mặn no bụng, một đĩa trái cây và bánh là đủ cho tiệc 2–3 tiếng.

![Cupcake và trà đặt trên khay tròn](/assets/blog/cupcake-va-tra.jpg)

Nhà đông trẻ nhỏ? [Cupcake](/banh/set-cupcake-kem-tuoi) để mỗi bé tự cầm một chiếc, đỡ cảnh giành miếng có bông hoa.

## Lịch gợi ý cho ngày tiệc

| Thời gian | Việc cần làm |
| --- | --- |
| Trước 2 giờ | Nhận bánh, cất ngăn mát |
| Trước 1 giờ | Bày bàn, bật nhạc, để sẵn dao và dĩa |
| Khách đến đủ | Ăn nhẹ, trò chuyện, chơi trò chơi |
| Sau 45–60 phút | Lấy bánh ra, thổi nến, chụp ảnh |
| Ngay sau đó | Cắt bánh, cất phần còn lại |

## Trò chơi không cần chuẩn bị

- Mỗi người kể một kỷ niệm với chủ tiệc, ai kể trùng phải hát
- Đoán ảnh hồi nhỏ của từng người trong nhóm
- Viết điều ước lên giấy, cất lại để mở vào sinh nhật năm sau

## Sau tiệc

Chia bánh còn lại vào hộp nhỏ cho khách mang về, vừa đỡ dọn vừa ấm lòng. Phần giữ lại thì cất theo [cách bảo quản bánh kem](/tin-tuc/cach-bao-quan-banh-kem) để hôm sau vẫn ngon.

Bánh là việc nên xong sớm nhất. Bạn ghé trang [Đặt bánh trước](/banh) để chọn mẫu, hoặc xem bánh [có sẵn hôm nay](/banh-san) nếu tiệc đến hơi gấp.

*Ảnh trong bài là ảnh minh họa.*`,
  },
  {
    slug: 'size-banh-sinh-nhat-theo-so-nguoi',
    title: 'Chọn size bánh sinh nhật theo số người, khỏi lo thiếu',
    excerpt: 'Tiệc 4 người hay 20 người thì đặt bánh bao nhiêu phân? Bảng gợi ý này giúp bạn chọn size bánh sinh nhật vừa đủ, không thiếu cũng không thừa.',
    category: 'Cẩm nang chọn bánh',
    coverImage: '/assets/blog/banh-kem-nen-sinh-nhat.jpg',
    coverAlt: 'Bánh kem phủ cốm màu cắm nến sinh nhật',
    focusKeyword: 'size bánh sinh nhật',
    seoTitle: 'Size bánh sinh nhật theo số người: bảng gợi ý',
    seoDescription: 'Bảng chọn size bánh sinh nhật từ 9cm đến 35cm theo số người ăn, kèm mẹo chọn cốt cao, cốt thấp và cách chia bánh cho tiệc đông.',
    author: 'Cake Crush',
    content: `Chọn **size bánh sinh nhật** không khó như bạn nghĩ. Bánh nhỏ quá thì thiếu phần, lớn quá lại phải cất tủ lạnh mấy ngày. Bạn chỉ cần biết ba điều: bao nhiêu người ăn, bánh là món chính hay món tráng miệng, và bạn muốn cắt ổ hay chia sẵn từng phần.

## Bảng size bánh sinh nhật theo số người

Số người dưới đây tính cho bánh tròn, mỗi người một lát vừa ăn.

| Đường kính | Phù hợp cho |
| --- | --- |
| 9cm | 1–2 người |
| 12cm | 2–4 người |
| 14cm | 4–6 người |
| 16cm | 6–8 người |
| 18cm | 8–10 người |
| 20cm | 10–14 người |
| 24cm | 16–20 người |
| 30cm | 25–30 người |
| 35cm | 35–40 người |

Không phải mẫu nào cũng có đủ các cỡ này. Khi mở từng mẫu trong trang [Đặt bánh trước](/banh), bạn sẽ thấy đúng những kích thước mẫu đó nhận làm.

## Khi nào nên tăng hoặc giảm một cỡ

**Lên một cỡ** nếu bánh là món ngọt duy nhất của buổi tiệc, hoặc nhà có nhiều bạn nhỏ mê kem.

**Giữ nguyên hoặc xuống một cỡ** nếu bữa tiệc đã có nhiều món, hay mọi người chỉ ăn một miếng nhỏ cho vui.

> Phân vân giữa hai cỡ? Bạn cứ nhắn số người lớn và số trẻ em, tiệm sẽ gợi ý cỡ vừa nhất.

## Cốt thấp hay cốt cao?

Cùng một đường kính, bánh cốt cao cho lát bánh dày hơn và lên hình đứng dáng hơn. Bánh cốt thấp nhẹ nhàng, hợp với nhóm ăn ít ngọt. Mẫu [Kem Sữa Tươi Dâu](/banh/banh-kem-sua-tuoi-dau-toi-gian) có cả hai kiểu để bạn chọn.

## Tiệc chỉ có hai người

Một chiếc [Mini Bento 9cm](/banh/mini-cake-bento-ribbon-9cm) là vừa xinh. Mặt bánh nhỏ nên lời chúc cũng cần ngắn, tốt nhất dưới 20 ký tự.

## Tiệc văn phòng, tiệc đông người

Cắt một ổ bánh cho 20 người khá mất thời gian. Bạn có thể chọn bánh chia sẵn từng phần:

- [Cupcake](/banh/set-cupcake-kem-tuoi) theo set từ 4 đến 30 chiếc
- [Mousse trái cây](/banh/banh-mousse-trai-cay-tuoi) dạng set ly
- Một ổ nhỏ để thổi nến, kèm set chia phần để mời mọi người

## Trước khi đặt, bạn ghi sẵn

1. Số người lớn và số trẻ em
2. Ngày, giờ cần nhận bánh
3. Vị bánh mọi người thích và món cần tránh
4. Lời chúc muốn viết lên bánh

Có đủ bốn thông tin này, bạn chọn mẫu và gửi yêu cầu rất nhanh. Tiệm sẽ nhắn lại để chốt mẫu, giá và giờ nhận cùng bạn.

*Ảnh trong bài là ảnh minh họa.*`,
  },
  {
    slug: 'loi-chuc-viet-len-banh-sinh-nhat',
    title: '40 lời chúc viết lên bánh sinh nhật, ngắn mà vẫn tình',
    excerpt: 'Mặt bánh nhỏ, lời muốn nói thì nhiều. Đây là những câu gọn gàng cho người yêu, ba mẹ, bạn thân và đồng nghiệp.',
    category: 'Tiệc & Sự kiện',
    coverImage: '/assets/blog/nen-chu-sinh-nhat.jpg',
    coverAlt: 'Nến chữ nhiều màu đang cháy trên bánh sinh nhật',
    focusKeyword: 'lời chúc viết lên bánh',
    seoTitle: '40 lời chúc viết lên bánh sinh nhật ngắn gọn',
    seoDescription: 'Gợi ý 40 lời chúc viết lên bánh sinh nhật cho người yêu, ba mẹ, bạn thân, em bé và đồng nghiệp, kèm mẹo chọn độ dài vừa với cỡ bánh.',
    author: 'Cake Crush',
    content: `Một **lời chúc viết lên bánh** hay thường chỉ có vài chữ. Mặt bánh không phải tấm thiệp, càng ngắn thì nét chữ càng to, rõ và lên hình càng đẹp. Bạn cứ lấy một câu dưới đây rồi thêm tên người nhận.

## Nên viết bao nhiêu chữ?

- Bánh mini 9cm: dưới 20 ký tự, tính cả khoảng trắng
- Bánh lớn hơn: một câu, tối đa hai dòng ngắn

Muốn nói nhiều hơn? Hãy để dành cho tấm thiệp. Bánh tiêu chuẩn ở tiệm có kèm thiệp chúc mừng.

## Cho người yêu

- Của em, tuổi mới
- Thương anh nhiều
- Thêm tuổi, thêm yêu
- Mãi là em bé nhé
- Tuổi mới có nhau
- Yêu em mỗi ngày
- Cùng già đi nhé
- Người em chọn

## Cho ba mẹ

- Con thương mẹ
- Ba là số một
- Mẹ mãi xinh đẹp
- Ba mẹ khỏe nhé
- Cảm ơn ba mẹ
- Nhà mình thương mẹ
- Ba ơi, tuổi mới vui
- Mẹ cười là con vui

## Cho bạn thân

- Già rồi nha bạn
- Thêm tuổi, bớt lầy
- Lại già thêm chút
- Mãi mận mãi keo
- Tuổi mới giàu nha
- Chơi tới già nhé
- Đẹp hơn năm ngoái
- Ế vui, ế khỏe

> Đùa vui thì nhớ xem ai sẽ có mặt lúc mở hộp bánh nhé.

## Cho em bé

- Bé tròn 1 tuổi
- Hay ăn chóng lớn
- Công chúa lên 3
- Siêu nhân lên 5
- Bé ngoan của mẹ
- Bé cười cả nhà vui
- Lớn thêm một chút
- Chào tuổi lên 4

## Cho đồng nghiệp và sếp

- Tuổi mới bứt phá
- Tuổi mới rực rỡ
- Deadline né bạn ra
- Tăng lương nha chị
- Sếp mãi trẻ nhé
- Cả team thương bạn
- Mừng tuổi mới, sếp!
- Vui hết hôm nay

## Không biết viết gì?

Thử nghĩ tới biệt danh chỉ hai người hiểu, câu người ấy hay nói, hoặc một chuyện vui trong năm vừa rồi. Một chữ riêng tư như vậy đáng nhớ hơn cả câu chúc dài.

## Để chữ trên bánh đẹp

Viết đủ dấu khi gửi yêu cầu, và kiểm tra lại tên người nhận một lần nữa. Nên chọn màu chữ tương phản với nền kem. Với [Tiramisu](/banh/banh-tiramisu-mascarpone-co-dien), mặt bánh phủ bột cacao nên hợp với bảng chữ rời hoặc topper hơn là viết trực tiếp.

Bạn đã có câu ưng ý? Chọn một chiếc [Mini Bento](/banh/mini-cake-bento-ribbon-9cm) nhỏ xinh, hoặc xem các mẫu lớn hơn ở trang [Đặt bánh trước](/banh).

*Ảnh trong bài là ảnh minh họa.*`,
  },
  {
    slug: 'cach-bao-quan-banh-kem',
    title: 'Cách bảo quản bánh kem để hôm sau vẫn ngon',
    excerpt: 'Tiệc tan mà bánh vẫn còn nửa ổ? Cất đúng cách, phần còn lại vẫn mềm và thơm cho bữa sáng hôm sau.',
    category: 'Chuyện nhà bếp',
    coverImage: '/assets/blog/lat-banh-kem-dau.jpg',
    coverAlt: 'Lát bánh bông lan kẹp kem và dâu tây phủ đường bột',
    focusKeyword: 'bảo quản bánh kem',
    seoTitle: 'Cách bảo quản bánh kem qua đêm vẫn mềm',
    seoDescription: 'Cách bảo quản bánh kem trong tủ lạnh: để ngăn nào, giữ được bao lâu, có nên cấp đông và dấu hiệu cho biết bánh không còn ăn được.',
    author: 'Cake Crush',
    content: `Muốn **bảo quản bánh kem** đúng cách, bạn chỉ cần nhớ hai chữ: lạnh và kín. Kem tươi, mousse hay phô mai đều chứa sữa, để ngoài lâu vừa chảy vừa dễ hỏng. Trời Đà Nẵng nóng ẩm nên càng phải để ý.

## Bánh kem để ngoài được bao lâu?

Tối đa khoảng **2 giờ** ở phòng mát. Nếu tiệc ngoài trời hoặc trời trên 32°C, bạn nên cất bánh sau 1 giờ. Tốt nhất là chỉ lấy bánh ra khi gần thổi nến, chụp ảnh xong thì cắt luôn.

## Cất bánh vào tủ lạnh

1. Gạt nến và các chi tiết trang trí không ăn được
2. Che phần mặt cắt bằng màng bọc thực phẩm để cốt bánh không bị khô
3. Cho bánh vào hộp kín, hoặc đậy lại hộp giấy rồi bọc thêm một lớp
4. Để ở ngăn mát 2–4°C, xa hành tỏi và đồ ăn nặng mùi

> Kem hút mùi rất nhanh. Một chiếc hộp kín đáng giá hơn mọi mẹo khác.

Bạn không có hộp đủ lớn? Cắt sẵn thành từng lát, xếp vào hộp nhỏ. Hôm sau lấy ra ăn cũng tiện hơn.

![Bánh cuộn kem dâu cắt lát trên đĩa](/assets/blog/banh-cuon-kem-dau.jpg)

## Mỗi loại bánh giữ được mấy ngày?

| Loại bánh | Nên ăn trong |
| --- | --- |
| Kem sữa tươi, có trái cây | 1–2 ngày |
| Mousse | 1–2 ngày |
| Tiramisu | Ngon nhất trong 24 giờ |
| Bông lan trứng muối | 1–2 ngày |

Đây là mốc để bánh còn ngon. Trái cây cắt sẵn thường xuống nhanh nhất, bạn nên ăn phần này trước.

## Có nên cho bánh vào ngăn đá?

Bánh kem có trái cây tươi thì không nên. Trái cây rã đông sẽ ra nước, làm kem loang và cốt bánh nhão. Cốt bánh trơn chưa phết kem thì cấp đông được, miễn là bọc thật kín.

## Khi nào nên bỏ bánh?

- Kem có vị chua hoặc mùi lạ
- Mặt bánh tách nước, nhớt
- Xuất hiện đốm mốc, dù chỉ một chỗ nhỏ
- Bánh đã để ngoài qua đêm

Đừng tiếc phần còn lại, nhất là khi trong nhà có trẻ nhỏ, bà bầu hoặc người lớn tuổi.

## Ăn lại sao cho ngon?

Lấy bánh ra khỏi tủ khoảng 10–15 phút trước khi ăn. Kem mềm lại, cốt bánh xốp hơn và vị rõ hơn hẳn so với lúc còn lạnh buốt.

Cách đỡ phải cất nhất vẫn là chọn ổ vừa đủ. Bạn xem [bảng size bánh theo số người](/tin-tuc/size-banh-sinh-nhat-theo-so-nguoi), hoặc ghé trang [Đặt bánh trước](/banh) để chọn mẫu có cỡ nhỏ.

*Ảnh trong bài là ảnh minh họa.*`,
  },
  {
    slug: 'cupcake-cho-tiec-van-phong',
    title: 'Cupcake cho tiệc văn phòng: chia mấy hộp là vừa?',
    excerpt: 'Không cần dao, không cần cắt, ai cũng có phần. Cách tính số cupcake cho nhóm từ 5 đến 30 người.',
    category: 'Tiệc & Sự kiện',
    coverImage: '/assets/blog/cupcake-kem-hong.jpg',
    coverAlt: 'Cupcake phủ kem hồng xoắn bồng bềnh',
    focusKeyword: 'cupcake',
    seoTitle: 'Cupcake cho tiệc văn phòng: đặt mấy hộp?',
    seoDescription: 'Gợi ý đặt cupcake cho tiệc văn phòng: bảng số lượng theo số người, cách chọn vị, thời gian đặt trước và mẹo bày bàn nhanh trong 5 phút.',
    author: 'Cake Crush',
    content: `**Cupcake** sinh ra để dành cho văn phòng. Mỗi người cầm một chiếc, đứng nói chuyện vẫn ăn được, xong tiệc chỉ cần gom giấy. Phần khó duy nhất là tính xem nên đặt bao nhiêu.

## Bảng số lượng cupcake theo số người

| Số người | Set phù hợp |
| --- | --- |
| 2–4 người | Hộp 4 cái |
| 4–6 người | Hộp 6 cái |
| 6–9 người | Hộp 9 cái |
| 10–12 người | Hộp 12 cái |
| 14–16 người | Hộp 16 cái |
| 18–20 người | Hộp 20 cái |
| 25–30 người | Hộp 30 cái |

Bảng này tính một chiếc cho mỗi người. Nếu tiệc rơi vào giờ xế, lúc ai cũng đói, bạn nên dư ra vài chiếc.

## Cupcake hay một ổ bánh lớn?

**Chọn cupcake** khi tiệc nhanh, đông người, ít chỗ ngồi hoặc không có sẵn dao dĩa.

**Chọn ổ bánh** khi có nhân vật chính cần thổi nến và chụp ảnh cả nhóm.

> Muốn cả hai? Một chiếc bento nhỏ để thổi nến, kèm hộp cupcake để chia.

Cách này vừa có khoảnh khắc, vừa không ai phải đứng cắt bánh cho hai mươi người.

![Quầy cupcake nhiều vị xếp tầng](/assets/blog/quay-cupcake.jpg)

## Chọn vị sao cho an toàn

Ở tiệm, [set cupcake](/banh/set-cupcake-kem-tuoi) có vani sữa tươi, socola, hoặc trộn cả hai. Khi chưa biết khẩu vị mọi người, set trộn là lựa chọn dễ nhất. Bạn nhớ hỏi trước xem có ai dị ứng sữa, trứng hay các loại hạt không.

## Đặt trước bao lâu?

Set từ 20 chiếc nên đặt trước 1–2 ngày. Nếu muốn vẽ hình riêng, như logo công ty hay tên từng người, bạn báo sớm để tiệm tư vấn mẫu và phụ phí.

Khi gửi yêu cầu, bạn ghi kèm:

- Giờ tiệc bắt đầu, để canh giờ giao sớm hơn một chút
- Tầng, tòa nhà và người nhận bánh
- Tên công ty hoặc lời chúc muốn thêm

## Bày bàn trong 5 phút

1. Lấy cupcake ra khỏi tủ mát trước giờ ăn khoảng 10 phút
2. Xếp thành vòng tròn trên khay, chiếc đẹp nhất ở giữa
3. Để khăn giấy ngay cạnh, đừng để ở góc bàn khác
4. Chụp ảnh trước khi mời, vì sau đó sẽ hết rất nhanh

## Còn dư thì sao?

Cho vào hộp kín, cất ngăn mát và ăn trong 1–2 ngày. Xem thêm [cách bảo quản bánh kem](/tin-tuc/cach-bao-quan-banh-kem) để kem không bị khô.

*Ảnh trong bài là ảnh minh họa.*`,
  },
  {
    slug: 'banh-tiramisu-la-gi',
    title: 'Bánh tiramisu có gì mà ai cũng mê?',
    excerpt: 'Cà phê, kem phô mai và một lớp cacao mỏng. Câu chuyện phía sau món bánh Ý và cách ăn cho trọn vị.',
    category: 'Chuyện nhà bếp',
    coverImage: '/assets/blog/banh-tiramisu.jpg',
    coverAlt: 'Lát bánh tiramisu phủ bột cacao trên đĩa trắng',
    focusKeyword: 'bánh tiramisu',
    seoTitle: 'Bánh tiramisu là gì? Nguồn gốc và cách ăn ngon',
    seoDescription: 'Bánh tiramisu là gì, gồm những lớp nào, có cồn hay không, ai nên cân nhắc khi ăn và cách giữ lạnh để bánh luôn mịn, thơm cà phê.',
    author: 'Cake Crush',
    content: `**Bánh tiramisu** là món tráng miệng của nước Ý, gồm bánh thấm cà phê xếp lớp với kem phô mai mascarpone, trên cùng phủ bột cacao. Không cần nướng cả ổ, không cần trang trí nhiều, vậy mà ăn một lần là nhớ.

## Cái tên nghĩa là gì?

Trong tiếng Ý, "tirami su" có thể hiểu là "kéo tôi lên", ý nói món bánh làm người ta tỉnh táo và vui hơn. Nghe cũng hợp lý, vì trong đó có cả cà phê lẫn cacao.

Món này thường được gắn với vùng đông bắc nước Ý và trở nên phổ biến từ khoảng nửa sau thế kỷ 20. Ai là người làm ra đầu tiên thì đến giờ vẫn còn tranh cãi.

## Bốn lớp làm nên hương vị

- **Bánh thấm cà phê:** mềm, đắng nhẹ, làm nền cho cả miếng bánh
- **Kem mascarpone:** béo, mịn, vị sữa dịu
- **Cà phê:** càng thơm thì bánh càng có chiều sâu
- **Bột cacao:** lớp cuối cùng, cân lại vị ngọt

> Miếng ngon là miếng có đủ bốn lớp trong cùng một muỗng.

## Tiramisu có cồn không?

Nhiều công thức truyền thống có thêm một chút rượu, và dùng trứng sống trong phần kem. Mỗi tiệm làm một kiểu. Nếu bánh dành cho trẻ nhỏ, bà bầu hoặc người kiêng cồn, bạn cứ hỏi thẳng tiệm về thành phần trước khi chốt.

Người nhạy với cà phê cũng nên lưu ý khi ăn buổi tối. [Tiramisu của Cake Crush](/banh/banh-tiramisu-mascarpone-co-dien) có bản ít cà phê với vị dịu hơn.

![Lát bánh mousse và các món tráng miệng trên bàn](/assets/blog/lat-banh-mousse.jpg)

## Khác gì với mousse?

Mousse nhẹ và tan nhanh, thường nghiêng về vị trái cây. Tiramisu đậm hơn, có lớp bánh thấm cà phê nên ăn chắc miệng hơn. Đang phân vân giữa hai loại, bạn đọc thêm bài [chọn vị bánh sinh nhật](/tin-tuc/chon-vi-banh-sinh-nhat).

## Ăn sao cho ngon?

1. Giữ bánh ở ngăn mát 2–4°C cho đến lúc ăn
2. Lấy ra khoảng 5–10 phút để kem mềm lại
3. Dùng muỗng xắn thẳng từ trên xuống để đủ các lớp
4. Ăn trong 24 giờ là ngon nhất

Bánh hợp với trà nóng hoặc cà phê không đường. Nước ngọt dễ làm lạt mất vị cacao.

## Dùng làm bánh sinh nhật được không?

Được chứ! Bạn có thể chọn ổ tròn, ổ trái tim hoặc set ly vuông để chia phần. Mặt bánh phủ cacao nên hợp với bảng chữ rời hoặc topper nhỏ hơn là viết chữ trực tiếp. Nếu cần một câu ngắn, xem [40 lời chúc viết lên bánh](/tin-tuc/loi-chuc-viet-len-banh-sinh-nhat).

*Ảnh trong bài là ảnh minh họa.*`,
  },
  {
    slug: 'chon-vi-banh-sinh-nhat',
    title: 'Chọn vị bánh sinh nhật: bánh kem, mousse hay tiramisu?',
    excerpt: 'Mỗi loại bánh có một tính cách riêng. Cùng xem nên chọn vị bánh sinh nhật nào cho trẻ nhỏ, người mê cà phê hay hội bạn ăn ít ngọt.',
    category: 'Cẩm nang chọn bánh',
    coverImage: '/assets/blog/ban-tiec-banh-ngot.jpg',
    coverAlt: 'Bàn tiệc nhiều loại bánh ngọt vị dâu, socola và trái cây',
    focusKeyword: 'vị bánh sinh nhật',
    seoTitle: 'Chọn vị bánh sinh nhật theo từng bữa tiệc',
    seoDescription: 'Gợi ý chọn vị bánh sinh nhật theo người ăn: kem sữa tươi nhẹ nhàng, mousse mát lạnh, tiramisu đậm cà phê, matcha và trà ô long ít ngọt.',
    author: 'Cake Crush',
    content: `Chọn **vị bánh sinh nhật** dễ hơn nhiều nếu bạn bắt đầu từ người sẽ ăn nó. Dưới đây là những dòng bánh ở tiệm và dịp hợp với từng loại.

## Kem sữa tươi: khi chưa biết khẩu vị mọi người

Cốt bánh mềm, kem nhẹ và ít ngọt, đi cùng trái cây tươi. Đây là lựa chọn dễ chiều nhất cho gia đình có cả ông bà lẫn các bé. Bạn có thể bắt đầu với [Kem Sữa Tươi Dâu](/banh/banh-kem-sua-tuoi-dau-toi-gian).

## Mousse: cho ngày nóng

Mousse mát lạnh, mịn và tan nhanh, có các vị trái cây chua ngọt như dâu tằm, chanh dây, xoài. [Mousse Trái Cây](/banh/banh-mousse-trai-cay-tuoi) có dạng ổ để cắt và dạng ly để chia phần. Bánh cần giữ lạnh, nên bạn hãy tính sẵn chỗ trong tủ.

## Tiramisu: cho người mê cà phê

[Tiramisu](/banh/banh-tiramisu-mascarpone-co-dien) thơm cà phê, béo mịn kem mascarpone và phủ bột cacao. Bánh ngon nhất trong 24 giờ, giữ ở 2–4°C. Có bản ít cà phê cho người thích vị dịu hơn.

> Tiệc có trẻ nhỏ? Bạn nên chọn thêm một vị không có cà phê để các bé ăn cùng.

## Matcha và trà ô long: cho hội ít ngọt

- [Matcha](/banh/banh-kem-matcha-trai-cay) dịu nhẹ, đi cùng dâu tây hoặc xoài
- [Trà Ô Long](/banh/banh-kem-tra-o-long) thanh, kết hợp nhãn hoặc cam quýt

## Bông lan trứng muối: khi nhà thích vị mặn

Trứng muối, chà bông và sốt béo làm [Bông Lan Trứng Muối](/banh/bong-lan-trung-muoi-sot-pho-mai) hợp cả bữa xế lẫn tiệc sinh nhật của người lớn.

## Socola: cho người hảo ngọt

[Socola](/banh/banh-socola-va-chocolate-cherry) có vị đắng nhẹ, kem mềm tan trong miệng. Nếu muốn thêm chút chua, bạn chọn bản Chocolate Cherry. Kem socola khá mềm nên hợp với kiểu trang trí gọn gàng hơn là tạo hình nổi cầu kỳ.

## Chọn nhanh theo tình huống

| Bữa tiệc | Gợi ý |
| --- | --- |
| Gia đình nhiều thế hệ | Kem sữa tươi trái cây |
| Trưa hè | Mousse, panna cotta |
| Bạn thân mê cà phê | Tiramisu, cà phê muối |
| Nhóm ăn ít ngọt | Matcha, trà ô long |
| Người thích vị mặn | Bông lan trứng muối |
| Người mê đồ ngọt | Socola, red velvet |

Nhà có nhiều khẩu vị khác nhau? Bạn có thể lấy một ổ chính để thổi nến, rồi thêm một set ly nhỏ vị khác.

Nếu bữa tiệc có người dị ứng sữa, trứng hoặc các loại hạt, bạn nhớ báo tiệm trước khi chốt mẫu.

Đã có vị ưng ý rồi thì chọn cỡ thôi. Bảng [size bánh theo số người](/tin-tuc/size-banh-sinh-nhat-theo-so-nguoi) sẽ giúp bạn phần này.

*Ảnh trong bài là ảnh minh họa.*`,
  },
  {
    slug: 'dat-banh-sinh-nhat-da-nang',
    title: 'Đặt bánh sinh nhật Đà Nẵng: cần chuẩn bị gì?',
    excerpt: 'Đặt trước mấy ngày, cần bánh gấp thì sao, nhận ở đâu? Những điều nên biết trước khi đặt bánh sinh nhật Đà Nẵng tại Cake Crush.',
    category: 'Cẩm nang chọn bánh',
    coverImage: '/assets/blog/banh-socola-dau-tay.jpg',
    coverAlt: 'Bánh kem dâu tây phủ socola nhìn từ trên xuống',
    focusKeyword: 'bánh sinh nhật Đà Nẵng',
    seoTitle: 'Đặt bánh sinh nhật Đà Nẵng: cần chuẩn bị gì?',
    seoDescription: 'Kinh nghiệm đặt bánh sinh nhật Đà Nẵng: nên đặt trước mấy ngày, cần bánh gấp thì chọn gì, nhận tại tiệm hay giao tận nơi và địa chỉ 5 cửa hàng.',
    author: 'Cake Crush',
    content: `Bạn đang tìm nơi đặt **bánh sinh nhật Đà Nẵng** mà chưa biết bắt đầu từ đâu? Chỉ cần chốt được ngày nhận, số người ăn và kiểu bánh mình thích, phần còn lại tiệm sẽ lo cùng bạn.

## Nên đặt bánh trước bao lâu?

Với bánh kem sữa tươi, bạn nên đặt trước **1–2 ngày** để tiệm có thời gian chăm chút phần trang trí. Vài trường hợp cần sớm hơn:

- Bánh mini trang trí bột giấy Nhật: trước 2–3 ngày
- Set cupcake từ 20 chiếc: trước 1–2 ngày
- Bánh tiệc, bánh cưới hoặc mẫu theo chủ đề riêng: càng sớm càng tốt để cùng lên ý tưởng

## Cần bánh ngay hôm nay thì sao?

Bạn mở trang [Có sẵn hôm nay](/banh-san) để xem bánh đang có ở từng cửa hàng. Nếu muốn làm mới trong ngày, tiệm nhận các mẫu đơn giản với tối đa 2 chi tiết nhỏ.

## Đặt bánh trên webapp như thế nào?

1. Chọn mẫu ở trang [Đặt bánh trước](/banh)
2. Chọn kích thước, hương vị, cách trang trí và ngày nhận. Giá dự kiến hiện ra ngay
3. Gửi yêu cầu, bạn sẽ có một mã để theo dõi
4. Tiệm nhắn lại để chốt mẫu, giá cuối cùng và giờ nhận

Bạn không phải thanh toán trên webapp. Đơn chỉ được chốt sau khi bạn và tiệm đã trao đổi xong.

## Nhận tại tiệm hay giao tận nơi?

Cả hai đều được. Phí giao và khung giờ sẽ được báo rõ khi tiệm nhắn cho bạn. Nếu muốn ghé lấy, Cake Crush có 5 cửa hàng tại Đà Nẵng:

- 74 Trần Quốc Toản
- 389 Núi Thành
- V5 B05.45 Khu Đô Thị FPT
- 111 Nguyễn Công Trứ, Sơn Trà
- 778 Tôn Đức Thắng, Liên Chiểu

Giờ mở cửa và cách liên hệ từng nơi có ở trang [Liên hệ](/lien-he).

## Viết gì lên bánh?

Lời chúc ngắn luôn đẹp hơn. Với bánh mini 9cm, bạn nên giữ dưới 20 ký tự, ví dụ "Mừng tuổi mới, Na!". Bánh lớn viết được dài hơn, nhưng một câu vẫn là đủ. Bạn nhớ kiểm tra lại dấu và tên người nhận trước khi gửi yêu cầu.

## Mang bánh về sao cho đẹp?

- Đặt hộp bánh ở mặt phẳng, tránh để trên đùi hoặc treo xe
- Tránh nắng, nhất là buổi trưa. Kem sữa tươi mềm nhanh khi trời nóng
- Về nhà cất ngay vào ngăn mát, lấy ra khi gần thổi nến

Bạn chưa chắc nên lấy cỡ nào? Xem [bảng size bánh theo số người](/tin-tuc/size-banh-sinh-nhat-theo-so-nguoi) trước khi đặt nhé.

*Ảnh trong bài là ảnh minh họa.*`,
  },
  {
    slug: 'banh-noel-chon-banh-giang-sinh',
    title: 'Bánh Noel: chọn vị nào cho bữa tiệc Giáng sinh?',
    excerpt: 'Đỏ nhung, socola cherry hay bạc hà mát lạnh? Gợi ý chọn bánh theo số người và không khí bữa tiệc cuối năm.',
    category: 'Xu hướng & Mùa lễ',
    coverImage: '/assets/blog/banh-giang-sinh.jpg',
    coverAlt: 'Bánh kem nhỏ phủ socola và quả mọng đỏ cho tiệc Giáng sinh',
    focusKeyword: 'bánh Noel',
    seoTitle: 'Bánh Noel: chọn vị nào cho tiệc Giáng sinh?',
    seoDescription: 'Gợi ý chọn bánh Noel theo vị, theo số người và kiểu tiệc: Red Velvet, socola cherry, Chocomint, cupcake, kèm mẹo đặt bánh mùa cao điểm.',
    author: 'Cake Crush',
    content: `Chọn **bánh Noel** vui nhất là lúc cả nhà cùng bàn: người mê socola, người chỉ muốn thứ gì nhẹ nhàng sau bữa ăn no. Bạn thử bắt đầu từ không khí muốn có trên bàn tiệc, rồi chọn vị theo đó.

## Bốn vị bánh hợp không khí Noel

### Red Velvet: đỏ nhung, ấm áp

Cắt ra là thấy ngay sắc đỏ mùa lễ. [Red Velvet](/banh/banh-red-velvet) có hai kiểu phủ: kem phô mai đậm vị, hoặc kem sữa tươi nhẹ hơn. Nhà có người lớn tuổi thì kem sữa tươi thường dễ ăn.

### Socola cherry: chua ngọt, hơi đắng

Màu nâu sẫm cùng cherry đỏ lên hình rất Giáng sinh. Trong mẫu [Socola](/banh/banh-socola-va-chocolate-cherry), bạn chọn phiên bản Chocolate Cherry để có vị chua ngọt này.

### Chocomint: mát lạnh như gió mùa

Ai thích bạc hà sẽ thích [Chocomint](/banh/banh-chocomint). Bánh có bản trang trí chuẩn và bản có gấu, hợp với nhà có em bé.

### Cupcake: mỗi người một chiếc

Tiệc đứng, tiệc công ty hay đổi quà cùng bạn bè thì [set cupcake](/banh/set-cupcake-kem-tuoi) tiện nhất. Không cần dao, không cần chia.

## Chọn theo số người

| Bữa tiệc | Gợi ý |
| --- | --- |
| Hai người | Bánh mini 9cm |
| Gia đình 4–6 người | Ổ 14cm |
| Nhóm bạn 8–10 người | Ổ 18cm |
| Tiệc công ty | Set cupcake, thêm một ổ nhỏ để chụp ảnh |

Mỗi mẫu có những cỡ riêng, ví dụ Red Velvet bắt đầu từ 16cm. Bạn xem thêm [bảng size bánh theo số người](/tin-tuc/size-banh-sinh-nhat-theo-so-nguoi) để chọn cho chắc.

![Bánh khúc cây phủ socola trên khay bạc, trang trí thông nhỏ](/assets/blog/banh-khuc-cay-noel.jpg)

## Bánh khúc cây là gì?

Đây là món tráng miệng Giáng sinh quen thuộc ở Pháp, tên gốc là bûche de Noël. Bánh bông lan được cuộn lại, phủ kem socola rồi cào vân như vỏ cây, gợi nhớ khúc củi cháy trong lò sưởi đêm Noel. Nếu bạn muốn một chiếc bánh theo ý tưởng này, hãy nhắn tiệm trước để được tư vấn có làm được không.

## Mẹo đặt bánh mùa cao điểm

- Gửi yêu cầu sớm. Phần lớn mẫu nên đặt trước 1–2 ngày, mẫu trang trí nhiều chi tiết cần lâu hơn
- Ghi rõ giờ bắt đầu tiệc để tiệm sắp giờ nhận hợp lý
- Lời chúc nên ngắn: "Merry Christmas" hoặc tên cả nhà là đủ xinh
- Cất bánh vào ngăn mát ngay khi về, lấy ra trước lúc ăn một chút

> Quên đặt trước? Bạn xem bánh [có sẵn hôm nay](/banh-san) ở [cửa hàng gần nhất](/tin-tuc/cua-hang-cake-crush-da-nang) trước đã nhé.

## Bày bàn cho đúng không khí

Một nhánh thông nhỏ, vài quả châu và dây đèn vàng là đủ. Để bánh ở giữa, chừa chỗ trống xung quanh cho dễ chụp ảnh và cắt bánh. Đồ trang trí không ăn được thì đặt cạnh đế, đừng để chạm vào mặt kem.

Bạn có thể xem các mẫu tiệm chọn riêng cho mùa lễ trong [Bộ sưu tập](/bo-suu-tap), rồi gửi yêu cầu để tiệm chốt mẫu, giá và giờ nhận cùng bạn.

*Ảnh trong bài là ảnh minh họa.*`,
  },
  {
    slug: 'banh-tet-bieu-tang-va-tiep-khach',
    title: 'Bánh Tết biếu tặng, tiếp khách: chọn sao cho hợp?',
    excerpt: 'Ngoài mứt và hạt dưa, bàn trà đầu năm thêm một chiếc bánh ít ngọt là có chuyện để nói. Chọn theo người nhận cho dễ.',
    category: 'Xu hướng & Mùa lễ',
    coverImage: '/assets/blog/hop-thiec-tra-o-long.jpg',
    coverAlt: 'Các hộp thiếc bánh trà ô long nhãn và cam quýt của Cake Crush',
    focusKeyword: 'bánh Tết biếu tặng',
    seoTitle: 'Bánh Tết biếu tặng và tiếp khách: gợi ý dễ chọn',
    seoDescription: 'Gợi ý chọn bánh Tết biếu tặng ba mẹ, đối tác, bạn bè và bánh tiếp khách: vị ít ngọt, cách chọn hộp, thời điểm đặt và cách giữ bánh ngon.',
    author: 'Cake Crush',
    content: `Chọn **bánh Tết biếu tặng** khó ở chỗ nhà nào cũng đã đầy bánh kẹo. Một chiếc bánh tươi, vị nhẹ, cắt ra mời trà được ngay sẽ khác hẳn những hộp quà quen thuộc. Bí quyết là nghĩ về người nhận trước, rồi mới chọn vị.

## Biếu ai, chọn vị gì?

| Người nhận | Vị nên chọn |
| --- | --- |
| Ông bà, ba mẹ | Trà ô long, bông lan trứng muối |
| Đối tác, đồng nghiệp | Burnt cheesecake bản hộp quà |
| Bạn bè | Combo tiệc trà nhiều vị |
| Nhà có trẻ nhỏ | Cupcake, mỗi bé một chiếc |

### Trà ô long: thanh và ít ngọt

[Bánh trà ô long](/banh/banh-kem-tra-o-long) có vị nhãn hoặc cam quýt. Sau mấy ngày ăn nhiều món đậm vị, một lát bánh thơm trà rất dễ chịu, uống cùng trà nóng cũng hợp.

### Bông lan trứng muối: ai cũng ăn được

Vị mặn ngọt, chà bông tơi, không nhiều kem. [Bông lan trứng muối](/banh/bong-lan-trung-muoi-sot-pho-mai) có dạng ổ và dạng cupcake theo set, tiện khi nhà đông khách.

### Burnt cheesecake: gọn gàng, lịch sự

Mặt bánh nướng vàng nâu nên không cần trang trí nhiều. [Burnt cheesecake](/banh/burnt-cheesecake-basque) có phiên bản đóng hộp quà cỡ 12cm và 14cm, vừa tay để mang đi biếu.

![Hộp thiếc bánh rắc cánh hoa khô](/assets/blog/hop-thiec-hoa-kho.jpg)

## Bánh tiếp khách: ưu tiên dễ chia

Khách đầu năm thường ghé nhanh, uống chén trà rồi đi tiếp. Bánh nên lấy được bằng một tay và không làm bẩn áo dài:

- Tart trứng trong [Combo Tiệc Trà](/banh/combo-tiec-tra-va-banh-man)
- Cupcake bông lan trứng muối
- Bánh ổ cắt sẵn thành miếng nhỏ, cất hộp kín trong ngăn mát, có khách mới bày ra

> Bày ít một. Đĩa bánh vơi rồi thêm sẽ đẹp và tươi hơn một đĩa đầy để từ sáng.

## Khi nào nên đặt?

Những ngày cận Tết tiệm bánh nào cũng đông. Bạn nên chốt danh sách người nhận trước một tuần, rồi gửi yêu cầu sớm. Lịch mở cửa và lịch giao dịp Tết có thể khác ngày thường, nên bạn hỏi lại tiệm qua chat trước khi hẹn giờ với người nhận.

Bánh tươi không để lâu như mứt. Bạn nên nhận bánh **đúng ngày đi biếu**, và dặn người nhận cất ngăn mát, ăn sớm. Cách cất từng loại có trong bài [bảo quản bánh kem](/tin-tuc/cach-bao-quan-banh-kem).

## Lời chúc ngắn mà ấm

Bánh ổ thường viết được vài chữ, còn hộp quà thì hợp với một tấm thiệp nhỏ:

- Năm mới an yên
- Chúc nhà mình đủ đầy
- Tết vui, tiệc ngọt
- Cảm ơn vì một năm đồng hành

## Đặt số lượng cho công ty

Bạn chuẩn bị sẵn ba thông tin: số phần, ngày nhận và địa chỉ giao. Tiệm sẽ gợi ý mẫu, báo giá và sắp lịch cùng bạn qua trang [Liên hệ](/lien-he). Muốn xem trước vài lựa chọn, bạn ghé [Bộ sưu tập](/bo-suu-tap) nhé.

*Mẫu hộp và vị bánh có thể thay đổi theo mùa.*`,
  },
  {
    slug: 'cua-hang-cake-crush-da-nang',
    title: 'Cake Crush Đà Nẵng: 5 cửa hàng, ghé đâu gần bạn?',
    excerpt: 'Địa chỉ, giờ mở cửa của 5 cửa hàng và cách xem trước tiệm nào đang có bánh, để bạn khỏi chạy một vòng.',
    category: 'Tin tức',
    coverImage: '/assets/blog/hop-banh-cake-crush.jpg',
    coverAlt: 'Hộp bánh màu xanh của Cake Crush với dải ruy băng giấy',
    focusKeyword: 'Cake Crush Đà Nẵng',
    seoTitle: 'Cake Crush Đà Nẵng: địa chỉ và giờ mở cửa 5 tiệm',
    seoDescription: 'Địa chỉ, giờ mở cửa 5 cửa hàng Cake Crush Đà Nẵng ở Hải Châu, Sơn Trà, Ngũ Hành Sơn, Liên Chiểu và cách xem bánh có sẵn trước khi ghé.',
    author: 'Cake Crush',
    content: `**Cake Crush Đà Nẵng** hiện có 5 cửa hàng, trải từ trung tâm ra Sơn Trà, xuống phía nam và lên Liên Chiểu. Bạn lưu lại bài này, lúc cần bánh chỉ việc chọn chỗ gần mình nhất.

## Địa chỉ và giờ mở cửa

| Cửa hàng | Địa chỉ | Giờ mở cửa |
| --- | --- | --- |
| Trần Quốc Toản | 74 Trần Quốc Toản | 08:00 – 21:30 |
| Núi Thành | 389 Núi Thành | 08:00 – 21:30 |
| Nguyễn Công Trứ | 111 Nguyễn Công Trứ, Sơn Trà | 08:00 – 21:30 |
| Khu Đô Thị FPT | V5 B05.45 Khu Đô Thị FPT | 08:30 – 21:00 |
| Tôn Đức Thắng | 778 Tôn Đức Thắng, Liên Chiểu | 08:00 – 21:30 |

Điện thoại chung: **0905 999 470**. Giờ mở cửa ngày lễ có thể thay đổi, bạn gọi hoặc nhắn trước cho chắc.

## Ghé cửa hàng nào cho tiện?

- **Ở trung tâm, khu Hải Châu:** Trần Quốc Toản hoặc Núi Thành
- **Bên kia sông Hàn, khu Sơn Trà:** Nguyễn Công Trứ
- **Phía nam, gần Ngũ Hành Sơn:** Khu Đô Thị FPT
- **Phía tây bắc, khu Liên Chiểu:** Tôn Đức Thắng

## Xem tiệm nào đang có bánh trước khi đi

Mỗi cửa hàng có tủ bánh khác nhau, và bánh thay đổi trong ngày. Bạn mở trang [Có sẵn hôm nay](/banh-san), chọn cửa hàng gần mình rồi xem mẫu nào đang còn.

1. Chọn cửa hàng bạn muốn ghé
2. Lọc theo loại bánh hoặc số người ăn
3. Gửi yêu cầu, tiệm sẽ nhắn lại để xác nhận còn bánh

> Bạn nên đợi tiệm xác nhận rồi hãy chạy qua, nhất là buổi tối và cuối tuần. Chiếc bánh cuối cùng đôi khi đi rất nhanh!

![Hộp thiếc bánh trái cây tươi](/assets/blog/hop-thiec-trai-cay.jpg)

## Muốn đặt mẫu riêng thì sao?

Bạn chọn mẫu ở trang [Đặt bánh trước](/banh), điền kích thước, vị bánh và ngày nhận. Sau đó bạn chọn một trong hai cách:

- **Nhận tại tiệm:** chọn cửa hàng tiện đường nhất
- **Giao tận nơi:** điền địa chỉ, phí giao được báo rõ khi tiệm xác nhận

Webapp chỉ nhận yêu cầu chứ chưa thu tiền. Mẫu, giá và giờ nhận đều được chốt cùng bạn qua chat. Các bước chi tiết có ở trang [Cách đặt bánh](/chinh-sach-dat-banh).

## Vài câu hay được hỏi

### Đặt ở cửa hàng này, nhận ở cửa hàng khác được không?

Bạn chọn nơi nhận ngay khi gửi yêu cầu. Nếu muốn đổi sau đó, hãy nhắn tiệm sớm để được hỗ trợ sắp xếp lại.

### Mua bánh có kèm nến và dĩa không?

Bánh ổ tiêu chuẩn thường kèm dao, bộ dĩa nĩa và nến. Cần thêm nến số hay phụ kiện khác thì bạn ghi vào yêu cầu.

### Lần đầu mua, nên thử món nào?

Bạn thử [Kem Sữa Tươi Dâu](/banh/banh-kem-sua-tuoi-dau-toi-gian) nếu thích vị nhẹ, hoặc [Tiramisu](/banh/banh-tiramisu-mascarpone-co-dien) nếu mê cà phê. Còn phân vân thì đọc bài [chọn vị bánh](/tin-tuc/chon-vi-banh-sinh-nhat) nhé.

Hẹn gặp bạn ở tiệm!`,
  },
  {
    slug: 'banh-kem-lay-lien-da-nang',
    title: 'Bánh kem lấy liền ở Đà Nẵng: cần gấp thì làm gì?',
    excerpt: 'Chiều nay sinh nhật mà giờ mới nhớ? Vẫn kịp. Đây là cách tìm chiếc bánh có sẵn nhanh nhất, ít phải gọi hỏi nhất.',
    category: 'Cẩm nang chọn bánh',
    coverImage: '/assets/blog/hop-thiec-trai-cay.jpg',
    coverAlt: 'Các hộp thiếc bánh trái cây tươi của Cake Crush',
    focusKeyword: 'bánh kem lấy liền',
    seoTitle: 'Bánh kem lấy liền Đà Nẵng: cách tìm nhanh nhất',
    seoDescription: 'Cần bánh kem lấy liền ở Đà Nẵng? Xem bánh có sẵn theo cửa hàng, chọn cỡ thay thế, viết lời chúc và mang bánh về an toàn chỉ trong vài bước.',
    author: 'Cake Crush',
    content: `Cần **bánh kem lấy liền** thường rơi vào đúng ngày bận nhất. Bạn đừng vội gọi khắp nơi. Đi theo thứ tự dưới đây sẽ nhanh hơn, và bạn vẫn có chiếc bánh vừa ý.

## Bước 1: xem bánh đang có sẵn

Mở trang [Có sẵn hôm nay](/banh-san) và chọn cửa hàng gần bạn. Bạn sẽ thấy những mẫu đang có tại đó, kèm kích thước và số người ăn.

Hãy quyết định theo thứ tự này:

1. **Cỡ bánh** trước, vì thiếu phần là khó chữa nhất
2. **Vị bánh** sau, chọn vị dễ ăn nếu tiệc đông
3. **Kiểu trang trí** cuối cùng, vì vẫn thêm được nến và phụ kiện

## Bước 2: gửi yêu cầu và đợi xác nhận

Bánh trong tủ thay đổi liên tục, nên bạn gửi yêu cầu rồi đợi tiệm nhắn lại xác nhận còn bánh. Ghi luôn giờ bạn muốn đến lấy. Có xác nhận rồi hãy lên đường. Địa chỉ và giờ mở cửa có trong bài [5 cửa hàng Cake Crush](/tin-tuc/cua-hang-cake-crush-da-nang).

> Tiện cho tiệm hỗ trợ nhanh: số người ăn, giờ cần bánh, cửa hàng gần bạn và lời chúc muốn viết.

## Không còn đúng cỡ bạn cần?

| Bạn cần | Có thể đổi thành |
| --- | --- |
| Một ổ lớn | Hai ổ nhỏ khác vị |
| Ổ cho 4–6 người | Vài bánh mini, mỗi người một vị |
| Bánh cho văn phòng | Cupcake hoặc bánh theo set |

Hai ổ nhỏ khác vị thật ra rất vui: một ổ thổi nến, một ổ cắt mời mọi người. Bạn xem thêm [cách chọn size bánh](/tin-tuc/size-banh-sinh-nhat-theo-so-nguoi) để ước lượng cho vừa.

## Vẫn muốn mẫu đặt riêng trong ngày?

Với đơn gấp, tiệm nhận mẫu **đơn giản, tối đa 2 chi tiết nhỏ**, tùy lịch bếp hôm đó. Những thứ sau cần đặt trước, khó làm kịp:

- Bánh nhiều tầng
- Mẫu vẽ chi tiết hoặc tạo hình nổi
- Set cupcake số lượng lớn
- Mẫu cần trái cây hay phụ kiện theo mùa

Bạn chọn mẫu tối giản như [Kem Sữa Tươi Dâu](/banh/banh-kem-sua-tuoi-dau-toi-gian) thì khả năng kịp sẽ cao hơn.

## Làm bánh có sẵn thành của riêng mình

- Hỏi tiệm viết thêm lời chúc ngắn, tên và tuổi là đủ
- Cắm nến số hoặc nến xoắn
- Rắc ít hoa tươi quanh đế bánh, không đặt trực tiếp lên kem
- Kèm một tấm thiệp viết tay

Chưa biết viết gì, bạn mượn tạm một câu trong [40 lời chúc viết lên bánh](/tin-tuc/loi-chuc-viet-len-banh-sinh-nhat).

## Mang bánh về không bị lệch

Đặt hộp bánh trên mặt phẳng, tốt nhất là sàn xe hơi hoặc có người ngồi sau giữ thẳng. Tránh nắng, tránh treo hộp ở móc xe máy. Về tới nơi thì cất ngăn mát ngay, gần giờ thổi nến mới lấy ra.

Lần sau có dịp biết trước ngày, bạn [đặt bánh trước](/banh) 1–2 ngày để có nhiều mẫu chọn hơn nhé.

*Ảnh trong bài là ảnh minh họa.*`,
  },
  {
    slug: 'banh-bento-mini-tang-ban',
    title: 'Bánh bento mini: nhỏ xinh, tặng ai cũng hợp',
    excerpt: 'Một chiếc bánh 9cm trong hộp nhỏ, viết được một câu ngắn. Cách chọn dáng, chọn hộp và viết chữ để vừa xinh vừa rõ.',
    category: 'Xu hướng & Mùa lễ',
    coverImage: '/assets/blog/banh-mini-bento.jpg',
    coverAlt: 'Bánh bento mini màu hồng thắt nơ, trang trí hai quả cherry',
    focusKeyword: 'bánh bento',
    seoTitle: 'Bánh bento mini: chọn dáng, chọn hộp, viết chữ',
    seoDescription: 'Bánh bento mini là gì, cho mấy người ăn, chọn hộp bento hay hộp mica, viết chữ sao cho đẹp và nên đặt trước bao lâu? Xem gợi ý từ Cake Crush.',
    author: 'Cake Crush',
    content: `**Bánh bento** là chiếc bánh kem nhỏ, đặt gọn trong hộp giống hộp cơm mang đi. Kiểu bánh này bắt đầu được yêu thích ở Hàn Quốc, rồi thành món quà quen thuộc của nhiều bạn trẻ Việt Nam. Nhỏ, dễ mang, và mặt bánh vừa đủ cho một câu nói thật lòng.

## Bánh bento cho mấy người ăn?

Cỡ 9cm vừa cho **1–2 người**. Tiệm còn có bản siêu mini 6cm cho một người, hợp để tặng kèm hoa hoặc món quà khác.

Nhóm từ 4 người trở lên thì bạn nên chọn ổ lớn hơn, hoặc đặt vài chiếc bento khác vị để cùng nếm. Xem [bảng size bánh](/tin-tuc/size-banh-sinh-nhat-theo-so-nguoi) nếu bạn còn phân vân.

## Chọn dáng bánh

- **Tròn:** dễ viết chữ, hợp mọi dịp
- **Trái tim:** dành cho kỷ niệm, tỏ tình, hoặc chỉ để nói "thương"
- **Vuông:** lạ mắt, hợp kiểu trang trí tối giản

## Hộp bento, hộp mica hay hộp trắng?

| Loại hộp | Hợp với |
| --- | --- |
| Hộp bento | Mang đi học, đi làm, ăn ngay |
| Hộp mica trong suốt | Tặng quà, chụp ảnh, nhìn thấy bánh từ ngoài |
| Hộp trắng | Quà gọn gàng, muốn giữ bất ngờ tới lúc mở |

Bánh trong hộp mica cao hơn bánh hộp bento, nên có thêm chỗ để trang trí thành bánh. Bạn xem đủ các kiểu ở mẫu [Mini Bento](/banh/mini-cake-bento-ribbon-9cm).

## Viết gì lên mặt bánh nhỏ?

Tốt nhất là **dưới 20 ký tự**. Chữ ít thì nét to, đọc rõ, lên hình đẹp. Vài câu vừa khổ:

- Giỏi lắm rồi!
- Thương bạn nhiều
- Tuổi mới xinh yêu
- Hết giận nha
- Tốt nghiệp rồi nè

Cần thêm ý tưởng, bạn ghé bài [40 lời chúc viết lên bánh](/tin-tuc/loi-chuc-viet-len-banh-sinh-nhat).

> Muốn nói dài hơn thì viết vào thiệp. Mặt bánh cứ để một câu thôi, người nhận sẽ nhớ lâu hơn.

## Những dịp hợp với bánh bento

1. Sinh nhật chỉ có hai người
2. Chúc mừng bạn thân qua kỳ thi hoặc có việc mới
3. Kỷ niệm ngày quen nhau
4. Quà cảm ơn cô giáo, đồng nghiệp
5. Tự thưởng cho mình sau một tuần dài

## Đặt trước bao lâu?

Mẫu đơn giản nên đặt trước 1–2 ngày. Nếu bạn muốn trang trí bằng **bột giấy Nhật**, tiệm cần 2–3 ngày để chuẩn bị. Cần ngay hôm nay thì xem mục [có sẵn hôm nay](/banh-san), biết đâu có chiếc đúng ý.

Khi nhận bánh, bạn giữ hộp thẳng và cất ngăn mát. Bánh nhỏ nên mềm nhanh hơn ổ lớn, tránh để lâu ngoài trời nắng.

Đã nghĩ ra câu muốn viết chưa? Bạn chọn dáng, chọn hộp ở trang [Đặt bánh trước](/banh), rồi gửi yêu cầu cho tiệm nhé.

*Ảnh trong bài là ảnh minh họa.*`,
  },
];
