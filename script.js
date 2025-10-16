document.addEventListener('DOMContentLoaded', () => {
    const fileInput = document.getElementById('fileInput');
    const outputFormat = document.getElementById('outputFormat');
    const convertBtn = document.getElementById('convertBtn');
    const downloadLink = document.getElementById('downloadLink');

    convertBtn.addEventListener('click', async () => {
        const file = fileInput.files[0];
        if (!file) {
            alert('Please select a file to convert.');
            return;
        }

        const format = outputFormat.value;
        const formData = new FormData();
        formData.append('file', file);
        formData.append('format', format);

        try {
            const response = await fetch('/convert', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                throw new Error('Conversion failed.');
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            
            downloadLink.href = url;
            downloadLink.download = `converted.${format}`;
            downloadLink.style.display = 'block';
            downloadLink.textContent = `Download Converted File (${format.toUpperCase()})`;

        } catch (error) {
            console.error('Error:', error);
            alert('An error occurred during conversion.');
        }
    });
});
