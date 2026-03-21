const express = require('express');
const AWS = require('aws-sdk');
const cors = require('cors');
require('dotenv').config();
const fetch = require('node-fetch'); // ensure node-fetch installed

const app = express();
app.use(cors());
app.use(express.json());

const s3 = new AWS.S3({
  endpoint: `https://s3.wasabisys.com`,
  accessKeyId: process.env.ACCESS_KEY,
  secretAccessKey: process.env.SECRET_KEY,
  region: process.env.REGION,
  signatureVersion: 'v4'
});

// ✅ PROXY ALL /image/* REQUESTS
app.use('/image', async (req, res) => {
  try {
    // remove leading /image/ from path
    const filePath = req.path.substring(1); // removes the initial '/'

    const params = {
      Bucket: process.env.BUCKET,
      Key: filePath,
      Expires: 300
    };

    // get presigned URL from Wasabi
    const signedUrl = await s3.getSignedUrlPromise('getObject', params);

    // fetch file from Wasabi
    const response = await fetch(signedUrl);
    const buffer = await response.arrayBuffer();

    // determine MIME type from file extension
    const ext = filePath.split('.').pop().toLowerCase();
    const mimeTypes = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      gif: 'image/gif'
    };
    const contentType = mimeTypes[ext] || 'image/jpeg';

    // set headers to force browser to display image inline
    res.set({
      'Content-Type': contentType,
      'Content-Disposition': 'inline',
      'Cache-Control': 'public, max-age=31536000'
    });

    res.send(Buffer.from(buffer));
  } catch (err) {
    console.error(err);
    res.status(500).send('Error loading image');
  }
});


//Generate view URL
app.post('/view-url', async (req, res) => {
  try {
    const { filePath } = req.body;

    const params = {
      Bucket: process.env.BUCKET,
      Key: filePath,
      Expires: 60 * 5,

      // THIS IS THE FIX
      ResponseContentDisposition: 'inline'
    };

    const viewUrl = await s3.getSignedUrlPromise('getObject', params);

    res.json({ viewUrl });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Generate upload URL
app.post('/upload-url', async (req, res) => {
  const { fileName, fileType } = req.body;

  const key = `${Date.now()}-${fileName}`;

  const params = {
  Bucket: process.env.BUCKET,
  Key: key,
  Expires: 300,
  ContentType: fileType
  };

  try {
    const uploadUrl = await s3.getSignedUrlPromise('putObject', params);

    const filePath = `${key}`;

    res.json({ uploadUrl, filePath });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => console.log('Server running'));
