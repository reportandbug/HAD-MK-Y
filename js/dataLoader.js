/**
 * Harici JSON veri yükleyicisi (story.json, map.json, dublaj.json)
 * Dosyalar henüz public/data/ içinde yoksa kırmızı konsol hatası üretmeden
 * gömülü eksiksiz 74 Ana + 16 Yan görev, 16 Başarım ve 64 Dublaj satırıyla açılır.
 */

import { ASSET_PATHS } from './config.js';

export const EMBEDDED_STORY = {
  chapters: [
    { id: 1, code: 'ch1', title: 'Bölüm 1 — İMZA' },
    { id: 2, code: 'ch2', title: 'Bölüm 2 — GÖLGE İŞLER' },
    { id: 3, code: 'ch3', title: 'Bölüm 3 — FAİZ' },
    { id: 4, code: 'ch4', title: 'Bölüm 4 — GİZLİ DEPO' },
    { id: 5, code: 'ch5', title: 'Bölüm 5 — ÇEVRE YOLU & SAHİL' },
  ],
  mainMissions: [
    // Bölüm 1 — İMZA (14 görev — tam oynanabilir zincir + serbest tetikleyiciler)
    { id: 'm1_01', chapter: 1, title: 'Koltukta Cips & TV', objective: 'Dairede rahatla ve kapıdaki hareketliliği bekle ([E])', zone: 'kadikoy', pos: [-13.2, 0, -23.5], reward: 0, voice: 'tr_1_01.wav' },
    { id: 'm1_02', chapter: 1, title: 'Kapı Zili', objective: 'Kargo görevlisinin yanına git ve zarfı imzala ([E])', zone: 'kadikoy', pos: [-11, 0, -14], reward: 2500, voice: 'tr_1_03.wav' },
    { id: 'm1_03', chapter: 1, title: '10 Milyonluk SMS', objective: 'Gelen şifreli SMS mesajını oku ve onayla ([E])', zone: 'kadikoy', pos: [-11, 0, -14], reward: 0, voice: 'tr_1_05.wav' },
    { id: 'm1_04', chapter: 1, title: 'Konferans Araması', objective: 'Müdür ve Kurt ile telefon bağlantısını dinle', zone: 'kadikoy', pos: [-4, 0, -12], reward: 0, voice: 'tr_1_07.wav' },
    { id: 'm1_05', chapter: 1, title: "Yalova Elmalı'ya Sür", objective: 'Park halindeki araca bin ([F]/[E]) ve Yalova çıkışına sür', zone: 'kadikoy', pos: [0, 0, 56], reward: 12000, voice: 'tr_1_09.wav' },
    { id: 'm1_06', chapter: 1, title: "Kurt'un Evi", objective: "Yalova Elmalı'daki Kurt'un evine uğra ([E])", zone: 'yalova', pos: [242, 0, -18], reward: 5000, voice: 'tr_1_11.wav' },
    { id: 'm1_07', chapter: 1, title: 'Yolda Dalga Geçiş', objective: 'Sahil yolunda ekiple kısa mola ver ([E])', zone: 'yalova', pos: [260, 0, 14], reward: 4000, voice: 'tr_1_12.wav' },
    { id: 'm1_08', chapter: 1, title: 'Sabah: Su Şakası', objective: 'Çeşme başında Kurt ile hesaplaş ([E])', zone: 'yalova', pos: [248, 0, -12], reward: 3500, voice: 'tr_1_13.wav' },
    { id: 'm1_09', chapter: 1, title: 'Bölüm 1 Tamam', objective: "İmza dosyasını Müdür'e teslim et ve yeni dönemi başlat", zone: 'yalova', pos: [272, 0, -8], reward: 25000, voice: 'tr_1_14.wav' },
    { id: 'm1_10', chapter: 1, title: 'Cips Bitti', objective: "Kadıköy'deki Minimarket'ten erzak al ([E])", zone: 'kadikoy', pos: [13.2, 0, -18], reward: 1500, voice: 'tr_1_02.wav' },
    { id: 'm1_11', chapter: 1, title: 'Komşu Selamı', objective: 'Fırın önündeki ihtiyar komşuyla konuş ([E])', zone: 'kadikoy', pos: [-13.2, 0, 14], reward: 1800, voice: 'tr_1_04.wav' },
    { id: 'm1_12', chapter: 1, title: "Yalova Elmalı'da Buluşma", objective: 'Elmalı kavşağındaki ekiple buluş ([E])', zone: 'yalova', pos: [260, 0, -28], reward: 6000, voice: 'tr_1_06.wav' },
    { id: 'm1_13', chapter: 1, title: 'Benzin İstasyonu', objective: 'Benzinlikten depo fişini ve telsiz pilini al ([E])', zone: 'yalova', pos: [284, 0, -24], reward: 4500, voice: 'tr_1_08.wav' },
    { id: 'm1_14', chapter: 1, title: 'Gizli Kasa', objective: 'Kilitli kapının şifresini (4827) gir ve kasayı yokla', zone: 'kadikoy', pos: [15.2, 0, 22.8], reward: 15000, voice: 'tr_1_10.wav' },

    // Bölüm 2 — GÖLGE İŞLER (28 görev)
    { id: 'm2_01', chapter: 2, title: 'Silahçı: Maymuncuk', objective: "Kadıköy Silahçı'dan maymuncuk takımını al", zone: 'kadikoy', pos: [20, 0, 24], reward: 8000, voice: 'tr_2_01.wav' },
    { id: 'm2_02', chapter: 2, title: 'Tefeci Villasına Sız', objective: 'Bahçe duvarından sessizce sız', zone: 'yalova', pos: [232, 0, 26], reward: 14000, voice: 'tr_2_02.wav' },
    { id: 'm2_03', chapter: 2, title: 'Kamera Kör Noktası', objective: 'Sokak elektrik kutusunu devre dışı bırak', zone: 'kadikoy', pos: [-26, 0, -6], reward: 7000, voice: 'tr_2_03.wav' },
    { id: 'm2_04', chapter: 2, title: 'Kilitli Odalar', objective: 'Keypad şifresini kır ve dosyaları al', zone: 'kadikoy', pos: [28, 0, 26], reward: 16000, voice: 'tr_2_04.wav' },
    { id: 'm2_05', chapter: 2, title: 'Sahte Plaka', objective: 'Oto Yıkama arkasından sahte 34 plakayı al', zone: 'kadikoy', pos: [24, 0, -40], reward: 9500, voice: 'tr_2_05.wav' },
    { id: 'm2_06', chapter: 2, title: 'Arka Sokak Görüşmesi', objective: 'Tekel arkasındaki muhbirle buluş', zone: 'kadikoy', pos: [-28, 0, 26], reward: 11000, voice: 'tr_2_06.wav' },
    { id: 'm2_07', chapter: 2, title: 'Büyük Malikane Baskını', objective: 'Tefeci malikanesinin belgelerini indir', zone: 'yalova', pos: [232, 0, 26], reward: 32000, voice: 'tr_2_07.wav' },
    { id: 'm2_08', chapter: 2, title: 'Karanlık Koridor', objective: 'Depo arkası geçişini kontrol et', zone: 'kadikoy', pos: [34, 0, 40], reward: 8500, voice: 'tr_2_08.wav' },
    { id: 'm2_09', chapter: 2, title: 'Telsiz Dinleme', objective: 'Polis frekansını radyodan yakala', zone: 'kadikoy', pos: [0, 0, -34], reward: 10000, voice: 'tr_2_09.wav' },
    { id: 'm2_10', chapter: 2, title: 'Zırhlı Araç Soygunu', objective: 'Ana caddede zırhlı sevkiyatı durdur', zone: 'kadikoy', pos: [0, 0, 20], reward: 48000, voice: 'tr_2_10.wav' },
    { id: 'm2_11', chapter: 2, title: 'Eski Depo Anahtarı', objective: 'Berber dükkanındaki emaneti al', zone: 'kadikoy', pos: [-20, 0, -4], reward: 9000, voice: 'tr_2_11.wav' },
    { id: 'm2_12', chapter: 2, title: 'Kayıp Fatura', objective: 'Kahve masasında unutulan zarfı al', zone: 'kadikoy', pos: [18, 0, 6], reward: 7500, voice: 'tr_2_12.wav' },
    { id: 'm2_13', chapter: 2, title: 'Gece Vardiyası', objective: 'Gece vakti liman bekçisini oyala', zone: 'yalova', pos: [275, 0, 38], reward: 13000, voice: 'tr_2_13.wav' },
    { id: 'm2_14', chapter: 2, title: 'Çift Taraflı Ajan', objective: 'Şüpheli kuryeyi takip et', zone: 'kadikoy', pos: [-8, 0, 36], reward: 15500, voice: 'tr_2_14.wav' },
    { id: 'm2_15', chapter: 2, title: 'Kaçakçı Şefi', objective: 'Sahildeki kaçakçı şefiyle anlaş', zone: 'yalova', pos: [264, 0, 48], reward: 29000, voice: 'tr_2_15.wav' },
    { id: 'm2_16', chapter: 2, title: 'Siyah Çanta', objective: 'Çantayı yakalanmadan teslim et', zone: 'kadikoy', pos: [14, 0, -32], reward: 18000, voice: 'tr_2_16.wav' },
    { id: 'm2_17', chapter: 2, title: 'Kör Işık', objective: 'Sokak lambası sigortasını kapat', zone: 'kadikoy', pos: [-16, 0, 22], reward: 6500, voice: 'tr_2_17.wav' },
    { id: 'm2_18', chapter: 2, title: 'İzleri Sil', objective: 'Olay yerindeki aracı değiştir', zone: 'kadikoy', pos: [22, 0, -10], reward: 11500, voice: 'tr_2_18.wav' },
    { id: 'm2_19', chapter: 2, title: 'Moda İskelesi', objective: 'İskele yönündeki paketi al', zone: 'kadikoy', pos: [-44, 0, 34], reward: 12500, voice: 'tr_2_19.wav' },
    { id: 'm2_20', chapter: 2, title: 'Gölge Kurye', objective: 'Yalova feribot saatini öğren', zone: 'yalova', pos: [248, 0, 42], reward: 10500, voice: 'tr_2_20.wav' },
    { id: 'm2_21', chapter: 2, title: 'Büro Baskını', objective: 'Senet odasından dekontları çek', zone: 'kadikoy', pos: [30, 0, 12], reward: 22000, voice: 'tr_2_21.wav' },
    { id: 'm2_22', chapter: 2, title: 'Sessiz Adım', objective: 'Eğilerek ([C]) nöbetçinin arkasından geç', zone: 'kadikoy', pos: [26, 0, 28], reward: 13500, voice: 'tr_2_22.wav' },
    { id: 'm2_23', chapter: 2, title: 'Sıfır Kayıt', objective: 'Eski sabit diski yok et', zone: 'yalova', pos: [284, 0, 10], reward: 14500, voice: 'tr_2_23.wav' },
    { id: 'm2_24', chapter: 2, title: 'Kayıp Hesap', objective: 'Tefecinin gizli defterini getir', zone: 'kadikoy', pos: [-30, 0, -28], reward: 19500, voice: 'tr_2_24.wav' },
    { id: 'm2_25', chapter: 2, title: 'Son Uyarı', objective: 'Sarı taksiyi takip et', zone: 'kadikoy', pos: [6, 0, -48], reward: 16500, voice: 'tr_2_25.wav' },
    { id: 'm2_26', chapter: 2, title: 'Alt Geçit', objective: 'Alt geçitte buluşma noktasını kontrol et', zone: 'kadikoy', pos: [-4, 0, 46], reward: 12000, voice: 'tr_2_26.wav' },
    { id: 'm2_27', chapter: 2, title: 'Temiz Para', objective: 'Döviz bürosuna zarfı bırak', zone: 'kadikoy', pos: [16, 0, -2], reward: 24000, voice: 'tr_2_27.wav' },
    { id: 'm2_28', chapter: 2, title: 'Polis Telsizi', objective: 'Polis aracından telsiz modülünü sök', zone: 'kadikoy', pos: [6, 0, 12], reward: 27000, voice: 'tr_2_28.wav' },

    // Bölüm 3 — FAİZ (8 görev)
    { id: 'm3_01', chapter: 3, title: 'Çete Liderinin Telefonu', objective: 'Liderin şifreli hattını dinle', zone: 'kadikoy', pos: [-14, 0, 14], reward: 21000, voice: 'tr_3_01.wav' },
    { id: 'm3_02', chapter: 3, title: 'Geciken Taksit', objective: 'Borçlu aracın plakasını doğrula', zone: 'kadikoy', pos: [12, 0, -26], reward: 18500, voice: 'tr_3_02.wav' },
    { id: 'm3_03', chapter: 3, title: 'Kasa Dairesi', objective: 'İkinci anahtarı kasadan al', zone: 'yalova', pos: [240, 0, -6], reward: 23000, voice: 'tr_3_03.wav' },
    { id: 'm3_04', chapter: 3, title: 'Ters Köşe', objective: 'Pusudan çıkmadan aracı değiştir', zone: 'kadikoy', pos: [34, 0, -20], reward: 26000, voice: 'tr_3_04.wav' },
    { id: 'm3_05', chapter: 3, title: 'Yalova Sanayi Girişi', objective: 'Sanayi bölgesine geçiş yap', zone: 'yalova', pos: [292, 0, -14], reward: 30000, voice: 'tr_3_05.wav' },
    { id: 'm3_06', chapter: 3, title: 'Faiz Defteri', objective: 'Gerçek alacaklı listesini fotoğrafla', zone: 'yalova', pos: [288, 0, 20], reward: 28000, voice: 'tr_3_06.wav' },
    { id: 'm3_07', chapter: 3, title: 'Sıradaki İsim', objective: 'Muhbirle benzinlikte tekrar buluş', zone: 'yalova', pos: [284, 0, -24], reward: 24500, voice: 'tr_3_07.wav' },
    { id: 'm3_08', chapter: 3, title: 'Alarm Sessizleştirme', objective: 'Sanayi alarm panelini sustur', zone: 'yalova', pos: [272, 0, 26], reward: 34000, voice: 'tr_3_08.wav' },

    // Bölüm 4 — GİZLİ DEPO (12 görev)
    { id: 'm4_01', chapter: 4, title: 'Depoya Sessiz Sızma', objective: 'Yan sokaktan gizli depoya yaklaş', zone: 'kadikoy', pos: [28, 0, 26], reward: 25000, voice: 'tr_4_01.wav' },
    { id: 'm4_02', chapter: 4, title: 'Dış Çevre', objective: 'Çöp konteynerlerinin arkasından ilerle', zone: 'kadikoy', pos: [36, 0, 18], reward: 19000, voice: 'tr_4_02.wav' },
    { id: 'm4_03', chapter: 4, title: 'Dev Koruma', objective: 'Kapıdaki ağır korumayı saf dışı bırak', zone: 'kadikoy', pos: [30, 0, 32], reward: 32000, voice: 'tr_4_03.wav' },
    { id: 'm4_04', chapter: 4, title: 'Havalandırma Şaftı', objective: 'Üst kattaki şaft kapağını aç', zone: 'kadikoy', pos: [38, 0, 34], reward: 21000, voice: 'tr_4_04.wav' },
    { id: 'm4_05', chapter: 4, title: 'Jeneratör Kesintisi', objective: 'Ana şalteri indir', zone: 'kadikoy', pos: [24, 0, 38], reward: 22500, voice: 'tr_4_05.wav' },
    { id: 'm4_06', chapter: 4, title: 'Güvenlik Kartı', objective: 'Vardiya şefinin kartını al', zone: 'kadikoy', pos: [34, 0, 22], reward: 26000, voice: 'tr_4_06.wav' },
    { id: 'm4_07', chapter: 4, title: 'Karanlık Yükleme', objective: 'Konteyner etiketlerini değiştir', zone: 'yalova', pos: [266, 0, 34], reward: 27000, voice: 'tr_4_07.wav' },
    { id: 'm4_08', chapter: 4, title: 'Kırık Kilit', objective: 'Arka rampadaki zinciri kır', zone: 'kadikoy', pos: [40, 0, 26], reward: 23000, voice: 'tr_4_08.wav' },
    { id: 'm4_09', chapter: 4, title: 'Gözetleme Odası', objective: 'Kamera kayıtlarını sil', zone: 'kadikoy', pos: [28, 0, 36], reward: 29500, voice: 'tr_4_09.wav' },
    { id: 'm4_10', chapter: 4, title: 'Sunucu Odası', objective: 'Ana veri diskini kopyala', zone: 'kadikoy', pos: [32, 0, 26], reward: 42000, voice: 'tr_4_10.wav' },
    { id: 'm4_11', chapter: 4, title: 'Acil Çıkış', objective: 'Polis gelmeden arabaya ulaş', zone: 'kadikoy', pos: [8, 0, 24], reward: 30000, voice: 'tr_4_11.wav' },
    { id: 'm4_12', chapter: 4, title: 'Dev Koruma Kapısı', objective: 'Son güvenlik kapısını geç ve Yalova yolunu aç', zone: 'kadikoy', pos: [28, 0, 26], reward: 45000, voice: 'tr_4_12.wav' },

    // Bölüm 5 — ÇEVRE YOLU & SAHİL (12 görev)
    { id: 'm5_01', chapter: 5, title: 'Çevre Yolu Kovalamacası', objective: 'Polis barikatından kaçarak güneye sür', zone: 'kadikoy', pos: [0, 0, 56], reward: 38000, voice: 'tr_5_01.wav' },
    { id: 'm5_02', chapter: 5, title: 'Yalova Sahili', objective: 'Sahil şeridinde buluşma noktasına ulaş', zone: 'yalova', pos: [260, 0, 44], reward: 40000, voice: 'tr_5_02.wav' },
    { id: 'm5_03', chapter: 5, title: 'Salla Final', objective: 'İskeledeki son planı onayla', zone: 'yalova', pos: [260, 0, 54], reward: 60000, voice: 'tr_5_03.wav' },
    { id: 'm5_04', chapter: 5, title: 'Fener Işığı', objective: 'Yalova fenerinden işaret bekle', zone: 'yalova', pos: [294, 0, 48], reward: 35000, voice: 'tr_5_04.wav' },
    { id: 'm5_05', chapter: 5, title: 'Son Araç', objective: 'Kaçış aracını sahile çek', zone: 'yalova', pos: [248, 0, 40], reward: 31000, voice: 'tr_5_05.wav' },
    { id: 'm5_06', chapter: 5, title: 'Çapraz Ateş', objective: 'Takipçileri atlat', zone: 'yalova', pos: [276, 0, 32], reward: 36000, voice: 'tr_5_06.wav' },
    { id: 'm5_07', chapter: 5, title: 'Siyah Tekne', objective: 'Motor sesini duyunca iskeleye koş', zone: 'yalova', pos: [256, 0, 56], reward: 44000, voice: 'tr_5_07.wav' },
    { id: 'm5_08', chapter: 5, title: 'Sessiz Radyo', objective: 'Tüm telsizleri kapat ve izi kaybettir', zone: 'yalova', pos: [268, 0, 12], reward: 33000, voice: 'tr_5_08.wav' },
    { id: 'm5_09', chapter: 5, title: 'Liman Kapısı', objective: 'Son kilidi aç', zone: 'yalova', pos: [284, 0, 42], reward: 37000, voice: 'tr_5_02.wav' },
    { id: 'm5_10', chapter: 5, title: 'Üçlü Hesap', objective: 'Gaddar, Kurt ve Müdür son kez toplanır', zone: 'yalova', pos: [260, 0, 22], reward: 50000, voice: 'tr_5_04.wav' },
    { id: 'm5_11', chapter: 5, title: 'Şafak Öncesi', objective: '10 Milyonu güvenli hesaba aktar', zone: 'yalova', pos: [242, 0, -18], reward: 100000, voice: 'tr_5_06.wav' },
    { id: 'm5_12', chapter: 5, title: 'Salı Hazırla', objective: 'Tuğra’nın Grubu sahilden ayrılır — final', zone: 'yalova', pos: [260, 0, 56], reward: 250000, voice: 'tr_5_08.wav' },
  ],
  sideMissions: [
    { id: 's01', title: 'Kadıköy Kahvecisi', objective: 'Kahve dükkanına sıcak teslimat yap', zone: 'kadikoy', pos: [18, 0, 6], reward: 4500 },
    { id: 's02', title: 'Gece Fırını', objective: 'Fırıncının kayıp çuvalını geri getir', zone: 'kadikoy', pos: [-19, 0, 10], reward: 3800 },
    { id: 's03', title: 'Tekel Nöbeti', objective: 'Tekel önündeki kavgayı ayır', zone: 'kadikoy', pos: [-18, 0, -24], reward: 5200 },
    { id: 's04', title: 'Berber Sırrı', objective: 'Berberdeki eski müşteriyi bul', zone: 'kadikoy', pos: [-20, 0, -4], reward: 4100 },
    { id: 's05', title: 'Sarı Taksi Yarışı', objective: 'Taksiyi al ve caddeyi tur at', zone: 'kadikoy', pos: [8, 0, -38], reward: 7500 },
    { id: 's06', title: 'Kayıp Kurye', objective: 'Arka sokaktaki paketi topla', zone: 'kadikoy', pos: [-34, 0, 12], reward: 6000 },
    { id: 's07', title: 'Sokak Kuşları', objective: 'Meydandaki kuşları ürkütmeden dolaş', zone: 'kadikoy', pos: [0, 0, 4], reward: 2500 },
    { id: 's08', title: 'Gece Devriyesi', objective: 'Polis aracını çalmadan gözle', zone: 'kadikoy', pos: [12, 0, 22], reward: 6800 },
    { id: 's09', title: 'Hurdalık Parçası', objective: 'Depo arkasındaki jantı getir', zone: 'kadikoy', pos: [36, 0, -34], reward: 5500 },
    { id: 's10', title: 'Kırık Tabela', objective: 'Karanlık sokaktaki sigortayı aç', zone: 'kadikoy', pos: [-24, 0, 32], reward: 4800 },
    { id: 's11', title: 'Elmalı Kahvesi', objective: "Yalova Elmalı'da çay ocağına uğra", zone: 'yalova', pos: [248, 0, -26], reward: 4200 },
    { id: 's12', title: 'Benzinlik Hesabı', objective: 'İstasyonun eski borcunu tahsil et', zone: 'yalova', pos: [284, 0, -24], reward: 6500 },
    { id: 's13', title: 'Sahil Bankı', objective: 'Unutulan çantayı kontrol et', zone: 'yalova', pos: [256, 0, 46], reward: 5000 },
    { id: 's14', title: 'Gece Balıkçısı', objective: 'İskele ucundaki kutuyu al', zone: 'yalova', pos: [272, 0, 52], reward: 5800 },
    { id: 's15', title: 'Yalova Çınarı', objective: 'Eski çınar altındaki mesajı oku', zone: 'yalova', pos: [238, 0, 8], reward: 4900 },
    { id: 's16', title: 'Yalova Feneri', objective: 'Fenerin tepesine yakın notu bul', zone: 'yalova', pos: [294, 0, 48], reward: 12000 },
  ],
  achievements: [
    { id: 'a01', title: 'İlk İmza', desc: 'Kurye zarfını imzala ve 10M SMS al.' },
    { id: 'a02', title: 'Anahtar Sende', desc: 'İlk kez bir aracı çal ([F]/[E]).' },
    { id: 'a03', title: 'Kanunsuz Sürücü', desc: 'Polis aracını ele geçir.' },
    { id: 'a04', title: 'El Freni Ustası', desc: 'Space ile sert kayma yap.' },
    { id: 'a05', title: 'Üç Silahşorlar', desc: 'Gaddar, Kurt ve Müdür arasında geçiş yap.' },
    { id: 'a06', title: 'Yalova Yolcusu', desc: "Kadıköy'den Yalova Elmalı'ya ulaş." },
    { id: 'a07', title: 'Sokak Yumruğu', desc: 'Bir NPC’yi yere ser.' },
    { id: 'a08', title: 'Sessiz Gölge', desc: 'Eğilme duruşunu ([C]) kullan.' },
    { id: 'a09', title: 'Şifre Çözücü', desc: 'Kilitli kapı Keypad şifresini gir.' },
    { id: 'a10', title: 'Gece Radyosu', desc: 'Radyo istasyonunu ([R]) değiştir.' },
    { id: 'a11', title: 'Hafıza Taze', desc: 'F5 ile hızlı kayıt al.' },
    { id: 'a12', title: 'Alacakaranlık', desc: 'Gün batımı ve ıslak gece arası geçiş yap.' },
    { id: 'a13', title: 'Bölüm 1 Tamam', desc: 'İMZA bölümünün finalini gör.' },
    { id: 'a14', title: 'Sarı Tehlike', desc: 'Taksi çalıp sokakta dolaş.' },
    { id: 'a15', title: 'Aranan Adam', desc: 'Aranma seviyesini 3 yıldıza çıkar.' },
    { id: 'a16', title: 'Kadıköy Efsanesi', desc: 'İlk 100.000 TL bakiyeye ulaş.' },
  ],
};

// 64 Türkçe dublaj satırı (tr_1_01.wav .. tr_5_08.wav)
export const EMBEDDED_DUBLAJ = (() => {
  const entries = {
    'tr_1_01.wav': { speaker: 'Gaddar', text: 'Bu saatte cips bile bayatlamış… TV’de yine aynı haberler.' },
    'tr_1_02.wav': { speaker: 'Gaddar', text: 'Sokak ıslak, hava tam bizim işlere göre. Cips de bitti iyi mi.' },
    'tr_1_03.wav': { speaker: 'Kurye', text: 'İyi akşamlar abi, şu zarfa bi imza alabilir miyim? Acil gönderi.' },
    'tr_1_04.wav': { speaker: 'Komşu', text: 'Gaddar oğlum, aşağıda yine o siyah arabalar dolaşıyor. Dikkat et.' },
    'tr_1_05.wav': { speaker: 'SMS — Bilinmeyen', text: 'HESAP: +10.000.000 TL BEKLEMEDE. BU GECE YALOVA ELMALI. KİMSEYE SÖYLEME.' },
    'tr_1_06.wav': { speaker: 'Kurt', text: 'Elmalı kavşağındayım, çayı söyledim. Geç kalma.' },
    'tr_1_07.wav': { speaker: 'Müdür', text: 'Dinle Gaddar. 10 milyonluk iş şaka değil. Kurt’u al, Yalova’ya in.' },
    'tr_1_08.wav': { speaker: 'Müdür', text: 'Benzinlikten telsiz pilini kapın, hatları dinliyor olabilirler.' },
    'tr_1_09.wav': { speaker: 'Gaddar', text: 'Anahtar hangi arabadaysa artık… [F] ile kapıyı açalım, Yalova bekliyor.' },
    'tr_1_10.wav': { speaker: 'Müdür', text: 'Kadıköy arka sokaktaki kilitli kapının şifresi dört sekiz iki yedi.' },
    'tr_1_11.wav': { speaker: 'Kurt', text: 'Hoş geldin ortak. Yolda polis çevirmesi var mıydı?' },
    'tr_1_12.wav': { speaker: 'Gaddar', text: 'Yalova sahili sessiz ama bu sessizlik hayra alamet değil.' },
    'tr_1_13.wav': { speaker: 'Kurt', text: 'Sabah sabah su şakası mı yapılır Gaddar? Sırılsıklam oldum!' },
    'tr_1_14.wav': { speaker: 'Müdür', text: 'İmza atıldı, bölüm kapandı. Asıl iş şimdi başlıyor.' },
    'tr_2_01.wav': { speaker: 'Silahçı', text: 'Maymuncuk seti tezgâhta. İz bırakmayın.' },
    'tr_2_02.wav': { speaker: 'Kurt', text: 'Villa sessiz. Eğilerek duvar dibinden gidelim.' },
    'tr_2_03.wav': { speaker: 'Müdür', text: 'Elektrik kutusunu indirirsen kameralar on dakika kör olur.' },
    'tr_2_04.wav': { speaker: 'Gaddar', text: 'Kilitli odanın paneli burada. Kodu girip içeri sızalım.' },
    'tr_2_05.wav': { speaker: 'Müdür', text: 'Yeni plaka hazır, eskiyi çöpe atın.' },
    'tr_2_06.wav': { speaker: 'Muhbir', text: 'Tefecinin adamları bu gece depo çevresinde olacak.' },
    'tr_2_07.wav': { speaker: 'Gaddar', text: 'Büyük malikane işi temiz bitti, kasayı boşaltalım.' },
    'tr_2_08.wav': { speaker: 'Kurt', text: 'Arka koridor temiz ama ışıklar titriyor.' },
    'tr_2_09.wav': { speaker: 'Müdür', text: 'Polis telsizini yakaladım, ekip Kadıköy caddesine dönüyor.' },
    'tr_2_10.wav': { speaker: 'Gaddar', text: 'Zırhlı araç köşeyi dönüyor, önünü kesiyoruz!' },
    'tr_2_11.wav': { speaker: 'Berber', text: 'Emanet koltuğun altındaydı, kimse görmeden al.' },
    'tr_2_12.wav': { speaker: 'Müdür', text: 'Kahve masasındaki zarfı aldın mı? Hayati bilgi var.' },
    'tr_2_13.wav': { speaker: 'Kurt', text: 'Gece vardiyasında bekçi uyukluyor, şansımız açık.' },
    'tr_2_14.wav': { speaker: 'Gaddar', text: 'Kurye bizi fark etti, arayı açmadan takip et.' },
    'tr_2_15.wav': { speaker: 'Kaçakçı Şefi', text: 'Tekne hazır ama bedeli ağır olacak, Müdür.' },
    'tr_2_16.wav': { speaker: 'Müdür', text: 'Siyah çantayı tek parça teslim et, soru sorma.' },
    'tr_2_17.wav': { speaker: 'Kurt', text: 'Sokak lambası söndü, karanlık işimize yarar.' },
    'tr_2_18.wav': { speaker: 'Gaddar', text: 'Bu araba çok göze battı, başka bir araç bakalım.' },
    'tr_2_19.wav': { speaker: 'Müdür', text: 'İskele tarafında paketi bıraktım.' },
    'tr_2_20.wav': { speaker: 'Kurt', text: 'Son feribot kalkmadan Yalova’ya geçmeliyiz.' },
    'tr_2_21.wav': { speaker: 'Gaddar', text: 'Senet odasının kilidini açtım, belgeleri topluyorum.' },
    'tr_2_22.wav': { speaker: 'Kurt', text: 'Sessiz ol, C tuşuyla eğil ve gölgede kal.' },
    'tr_2_23.wav': { speaker: 'Müdür', text: 'Sabit diskten iz kalmaması lazım.' },
    'tr_2_24.wav': { speaker: 'Gaddar', text: 'Tefecinin gizli defteri elimizde. Şah mat.' },
    'tr_2_25.wav': { speaker: 'Kurt', text: 'Sarı taksiyi kaçırma, şoför bizi bekliyor olabilir.' },
    'tr_2_26.wav': { speaker: 'Müdür', text: 'Alt geçitte buluşalım, yağmur hızlanıyor.' },
    'tr_2_27.wav': { speaker: 'Gaddar', text: 'Parayı temize çıkardık, sıra ekip payında.' },
    'tr_2_28.wav': { speaker: 'Kurt', text: 'Polis aracının telsizi bizde artık, her anonsu duyarız.' },
    'tr_3_01.wav': { speaker: 'Çete Lideri', text: 'Faiz işliyor Gaddar… Yarın sabaha kadar vaktiniz var.' },
    'tr_3_02.wav': { speaker: 'Müdür', text: 'Blöf yapıyor. Borçlu aracın plakasını doğrula.' },
    'tr_3_03.wav': { speaker: 'Kurt', text: 'İkinci anahtar Yalova’daki kasa dairesinde.' },
    'tr_3_04.wav': { speaker: 'Gaddar', text: 'Pusu! Aracı çevir, yan sokaktan çıkıyoruz!' },
    'tr_3_05.wav': { speaker: 'Müdür', text: 'Yalova sanayi girişinde kamera yok, hızlanın.' },
    'tr_3_06.wav': { speaker: 'Kurt', text: 'Alacaklı listesini çektim, bizim isim en üstte.' },
    'tr_3_07.wav': { speaker: 'Muhbir', text: 'Benzinlikten sonra sola dönün, devriye orada.' },
    'tr_3_08.wav': { speaker: 'Gaddar', text: 'Alarm sustu. Beş saniye daha geç kalsaydık bitmiştik.' },
    'tr_4_01.wav': { speaker: 'Müdür', text: 'Gizli depo Kadıköy’ün göbeğinde. Kimse fark etmemeli.' },
    'tr_4_02.wav': { speaker: 'Kurt', text: 'Konteynerlerin arasından süzülelim.' },
    'tr_4_03.wav': { speaker: 'Gaddar', text: 'Kapıdaki dev koruma sert bakıyor… Hazır ol.' },
    'tr_4_04.wav': { speaker: 'Kurt', text: 'Havalandırma şaftı açık, buradan ineriz.' },
    'tr_4_05.wav': { speaker: 'Müdür', text: 'Şalteri indir, karanlık bizim müttefikimiz.' },
    'tr_4_06.wav': { speaker: 'Gaddar', text: 'Güvenlik kartı cepte. Sunucu odasına gidiyoruz.' },
    'tr_4_07.wav': { speaker: 'Kurt', text: 'Etiketleri değiştirdim, sevkiyat bize dönecek.' },
    'tr_4_08.wav': { speaker: 'Gaddar', text: 'Zinciri kırdım, arka rampa açık.' },
    'tr_4_09.wav': { speaker: 'Müdür', text: 'Gözetleme odasındaki kayıtları silmeden çıkmayın.' },
    'tr_4_10.wav': { speaker: 'Kurt', text: 'Sunucu kopyalanıyor… Yüzde yüz! Hadi kaçalım!' },
    'tr_4_11.wav': { speaker: 'Gaddar', text: 'Sirenler yaklaşıyor! Arabaya bin!' },
    'tr_4_12.wav': { speaker: 'Müdür', text: 'Dev koruma kapısı açıldı. Artık çevre yolu bizim.' },
    'tr_5_01.wav': { speaker: 'Gaddar', text: 'Çevre yolunda barikat var! Gaza bas!' },
    'tr_5_02.wav': { speaker: 'Kurt', text: 'Yalova sahiline vardık, rüzgar tuz kokuyor.' },
    'tr_5_03.wav': { speaker: 'Müdür', text: 'Tekne ve sal hazır. Final başlıyor çocuklar.' },
    'tr_5_04.wav': { speaker: 'Gaddar', text: 'Fener ışığı iki kez çaktı. İşaret geldi!' },
    'tr_5_05.wav': { speaker: 'Kurt', text: 'Kaçış aracını sahile bıraktım, anahtar üstünde.' },
    'tr_5_06.wav': { speaker: 'Müdür', text: 'Hesap tamamlandı. On milyon artık bizim.' },
    'tr_5_07.wav': { speaker: 'Gaddar', text: 'Siyah tekne yanaşıyor! Hepiniz atlayın!' },
    'tr_5_08.wav': { speaker: 'Tuğra’nın Grubu', text: 'Kadıköy geride kaldı… Yol açık, gece bizim.' },
  };
  return entries;
})();

export const EMBEDDED_MAP = {
  version: 1,
  zones: ['kadikoy', 'yalova'],
  keypadLocation: { zone: 'kadikoy', x: 28, z: 26, code: '4827', label: 'Gizli Depo Kapısı' },
  transitionGate: {
    kadikoyToYalova: { x: 0, z: 58, radius: 7.5 },
    yalovaToKadikoy: { x: 260, z: -58, radius: 7.5 },
  },
};

async function safeFetchJson(url) {
  try {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) return null;
    const text = await res.text();
    if (!text.trim().startsWith('{') && !text.trim().startsWith('[')) return null;
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function loadGameData() {
  const [story, map, dublaj] = await Promise.all([
    safeFetchJson(ASSET_PATHS.storyJson),
    safeFetchJson(ASSET_PATHS.mapJson),
    safeFetchJson(ASSET_PATHS.dublajJson),
  ]);

  return {
    story: story?.mainMissions?.length ? story : EMBEDDED_STORY,
    map: map?.zones ? map : EMBEDDED_MAP,
    dublaj: dublaj && Object.keys(dublaj).length ? dublaj : EMBEDDED_DUBLAJ,
    sources: {
      story: story ? 'external' : 'embedded',
      map: map ? 'external' : 'embedded',
      dublaj: dublaj ? 'external' : 'embedded',
    },
  };
}
