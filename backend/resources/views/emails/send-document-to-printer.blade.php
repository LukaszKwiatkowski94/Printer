<!doctype html>
<html lang="pl">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Wydruk dokumentu</title>
</head>

<body style="margin:0;padding:24px;background:#f4f7f7;color:#263238;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #dfe7e7;border-radius:8px;">
        <tr>
            <td style="padding:28px 32px 12px;">
                <h1 style="margin:0;color:#00695c;font-size:24px;line-height:1.3;">Wydruk dokumentu</h1>
            </td>
        </tr>
        <tr>
            <td style="padding:8px 32px 24px;font-size:16px;line-height:1.6;">
                <p style="margin:0 0 20px;">Dokument został przesłany do drukarki. Plik znajduje się w załączniku.</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f7f7;border-radius:6px;">
                    <tr>
                        <td style="padding:14px 16px 4px;color:#607d8b;font-size:12px;text-transform:uppercase;">Plik</td>
                    </tr>
                    <tr>
                        <td style="padding:0 16px 12px;font-size:16px;overflow-wrap:anywhere;">{{ $filename }}</td>
                    </tr>
                    <tr>
                        <td style="padding:0 16px 4px;color:#607d8b;font-size:12px;text-transform:uppercase;">Data przesłania</td>
                    </tr>
                    <tr>
                        <td style="padding:0 16px 14px;font-size:16px;">{{ $uploadedAt }}</td>
                    </tr>
                </table>
                <p style="margin:20px 0 0;">Wiadomość została wygenerowana przez Printer App.</p>
            </td>
        </tr>
    </table>
</body>

</html>