package com.eazybuy.mediaservice.service;

import com.eazybuy.mediaservice.dto.MediaUploadResponse;
import org.springframework.web.multipart.MultipartFile;

public interface MediaService {
    MediaUploadResponse upload(MultipartFile file);
}
