package com.ptms.common;

import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final Set<String> ALLOWED = Set.of(
            "pdf", "doc", "docx", "ppt", "pptx", "xls", "xlsx", "csv", "png", "jpg", "jpeg", "txt",
            "webm", "ogg", "mp3", "wav", "m4a", "gif", "webp"
    );
    private static final long MAX_BYTES = 16L * 1024 * 1024;

    public Stored save(MultipartFile file, String folder) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Choose a file to upload");
        }
        String original = file.getOriginalFilename() == null ? "file" : Path.of(file.getOriginalFilename()).getFileName().toString();
        int dot = original.lastIndexOf('.');
        String extension = dot >= 0 ? original.substring(dot + 1).toLowerCase() : "";
        if (!ALLOWED.contains(extension)) {
            throw new BusinessException("Use a PDF, Word, PowerPoint, Excel, CSV, image, TXT, or audio file");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new BusinessException("File must be 16 MB or smaller");
        }
        try {
            return write(original, extension, folder, file.getSize(), file.getInputStream());
        } catch (IOException ex) {
            throw new BusinessException("The file could not be stored");
        }
    }

    public Stored saveBytes(byte[] data, String originalName, String folder) {
        if (data == null || data.length == 0) {
            throw new BusinessException("Choose a file to upload");
        }
        String original = originalName == null || originalName.isBlank() ? "file" : Path.of(originalName).getFileName().toString();
        int dot = original.lastIndexOf('.');
        String extension = dot >= 0 ? original.substring(dot + 1).toLowerCase() : "";
        if (!ALLOWED.contains(extension)) {
            throw new BusinessException("Use a PDF, Word, PowerPoint, Excel, CSV, image, TXT, or audio file");
        }
        if (data.length > MAX_BYTES) {
            throw new BusinessException("File must be 16 MB or smaller");
        }
        return write(original, extension, folder, data.length, new java.io.ByteArrayInputStream(data));
    }

    private Stored write(String original, String extension, String folder, long size, InputStream input) {
        String key = folder + "/" + UUID.randomUUID() + "." + extension;
        Path target = resolveInsideRoot(key);
        try {
            Files.createDirectories(target.getParent());
            try (InputStream in = input) {
                Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException ex) {
            throw new BusinessException("The file could not be stored");
        }
        return new Stored(original, key, extension, size);
    }

    public String mediaType(String fileName) {
        String name = fileName == null ? "" : fileName.toLowerCase();
        if (name.endsWith(".ogg")) return "audio/ogg";
        if (name.endsWith(".mp3")) return "audio/mpeg";
        if (name.endsWith(".wav")) return "audio/wav";
        if (name.endsWith(".m4a")) return "audio/mp4";
        if (name.endsWith(".webm")) return "audio/webm";
        if (name.endsWith(".png")) return "image/png";
        if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
        if (name.endsWith(".gif")) return "image/gif";
        if (name.endsWith(".webp")) return "image/webp";
        if (name.endsWith(".pdf")) return "application/pdf";
        if (name.endsWith(".docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        if (name.endsWith(".doc")) return "application/msword";
        return "application/octet-stream";
    }

    public Path resolve(String storageKey) {
        if (storageKey == null || storageKey.isBlank() || storageKey.startsWith("http")) {
            throw new ResourceNotFoundException("This item has no stored file");
        }
        Path target = resolveInsideRoot(storageKey);
        if (!Files.exists(target)) {
            throw new ResourceNotFoundException("File not found");
        }
        return target;
    }

    private Path resolveInsideRoot(String key) {
        if (key.contains("..") || key.startsWith("/") || key.startsWith("\\")) {
            throw new BusinessException("Invalid file path");
        }
        Path root = Path.of("uploads").toAbsolutePath().normalize();
        Path target = root.resolve(key).normalize();
        if (!target.startsWith(root)) {
            throw new BusinessException("Invalid file path");
        }
        return target;
    }

    public record Stored(String fileName, String storageKey, String fileType, long fileSize) {}
}
