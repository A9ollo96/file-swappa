const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const PDFDocument = require('pdfkit');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
ffmpeg.setFfmpegPath(ffmpegPath);

const app = express();
const port = 3000;

// Set up storage for uploaded files
const storage = multer.diskStorage({
    destination: './uploads',
    filename: (req, file, cb) => {
        cb(null, `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`);
    }
});

const upload = multer({ storage });

// Serve static files from the 'public' directory
app.use(express.static(__dirname));

// Route for file conversion
app.post('/convert', upload.single('file'), async (req, res) => {
    if (!req.file) {
        return res.status(400).send('No file uploaded.');
    }

    const { path: filePath, originalname } = req.file;
    const { format } = req.body;
    const outputFileName = `${path.parse(originalname).name}.${format}`;
    const outputPath = path.join(__dirname, 'converted', outputFileName);

    // Ensure the 'converted' directory exists
    if (!fs.existsSync(path.join(__dirname, 'converted'))) {
        fs.mkdirSync(path.join(__dirname, 'converted'));
    }

    try {
        const inputExt = path.extname(originalname).toLowerCase();
        const imageInputExt = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];
        const audioInputExt = ['.mp3', '.wav', '.ogg', '.flac'];

        const imageOutputFormats = ['png', 'jpg', 'gif', 'webp'];
        const audioOutputFormats = ['mp3', 'wav'];

        if (format === 'pdf' && imageInputExt.includes(inputExt)) {
            const doc = new PDFDocument();
            const stream = fs.createWriteStream(outputPath);
            doc.pipe(stream);
            doc.image(filePath, { fit: [500, 500], align: 'center', valign: 'center' });
            doc.end();
            await new Promise((resolve, reject) => {
                stream.on('finish', resolve);
                stream.on('error', reject);
            });
        } else if (imageInputExt.includes(inputExt) && imageOutputFormats.includes(format)) {
            await sharp(filePath)
                .toFormat(format)
                .toFile(outputPath);
        } else if (audioInputExt.includes(inputExt) && audioOutputFormats.includes(format)) {
            await new Promise((resolve, reject) => {
                ffmpeg(filePath)
                    .toFormat(format)
                    .on('end', resolve)
                    .on('error', reject)
                    .save(outputPath);
            });
        } else {
            return res.status(400).send('Unsupported conversion from ' + inputExt + ' to ' + format);
        }

        res.download(outputPath, outputFileName, (err) => {
            if (err) {
                console.error('Error sending file:', err);
            }
            // Clean up files
            fs.unlinkSync(filePath);
            fs.unlinkSync(outputPath);
        });
    } catch (error) {
        console.error('Conversion error:', error);
        fs.unlinkSync(filePath); // Clean up uploaded file on error
        res.status(500).send('Error during file conversion.');
    }
});

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});
