<x-mail::message>
    # Wydruk dokumentu

    Dokument został wysłany do drukarki HP.

    <x-mail::panel>
        **Plik:** {{ $filename }}
        **Data przesłania:** {{ $uploadedAt }}
    </x-mail::panel>

    Dokument jest już w kolejce do wydruku.

    Pozdrawiamy,
    **Printer App**
</x-mail::message>