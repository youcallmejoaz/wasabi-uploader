const express = require('express');
const AWS = require('aws-sdk');
const cors = require('cors');
require('dotenv').config();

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

// Generate upload URL
app.post('/upload-url', async (req, res) => {
  const { fileName, fileType } = req.body;

  const key = `${Date.now()}-${fileName}`;

  const params = {
  Bucket: process.env.BUCKET,
  Key: key,
  Expires: 300,
  ContentType: fileType,
  ACL: 'public-read'
  };

  try {
    const uploadUrl = await s3.getSignedUrlPromise('putObject', params);

    const fileUrl = `https://s3.wasabisys.com/${process.env.BUCKET}/${key}`;

    res.json({ uploadUrl, fileUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => console.log('Server running'));
