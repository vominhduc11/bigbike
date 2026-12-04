package com.bigbike.bigbike_backend.persistence.repository.media;

import com.bigbike.bigbike_backend.persistence.entity.media.MediaEntity;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MediaJpaRepository extends JpaRepository<MediaEntity, UUID>,
        JpaSpecificationExecutor<MediaEntity> {

    Optional<MediaEntity> findByLegacyId(Long legacyId);

    List<MediaEntity> findByLegacyIdIn(java.util.Collection<Long> legacyIds);

    Optional<MediaEntity> findFirstByFilePath(String filePath);

    List<MediaEntity> findByFilePathIn(java.util.Collection<String> filePaths);

    Optional<MediaEntity> findByContentSha256(String contentSha256);

    List<MediaEntity> findByPublicUrlIn(java.util.Collection<String> publicUrls);

    /** Scalar projection avoids loading filenames, metadata and responsive-size JSON on public reads. */
    interface PublicImageDimensions {
        String getPublicUrl();
        Integer getWidth();
        Integer getHeight();
    }

    @Query("select m.publicUrl as publicUrl, m.width as width, m.height as height "
            + "from MediaEntity m where m.publicUrl in :publicUrls")
    List<PublicImageDimensions> findImageDimensionsByPublicUrlIn(
            @Param("publicUrls") java.util.Collection<String> publicUrls);

    List<MediaEntity> findByStorageProvider(String storageProvider);

    /** The values a saved record can refer to a file by; skips metadata and responsive-size JSON. */
    interface UnplacedMedia {
        UUID getId();
        String getFilePath();
        String getPublicUrl();
    }

    @Query("select m.id as id, m.filePath as filePath, m.publicUrl as publicUrl "
            + "from MediaEntity m where m.folderId is null and upper(m.status) <> 'DELETED'")
    List<UnplacedMedia> findUnplaced();

    /** Re-checks the folder while updating so a folder picked by a person is never overwritten. */
    @Modifying
    @Query("update MediaEntity m set m.folderId = :folderId, m.updatedAt = :updatedAt "
            + "where m.id in :ids and m.folderId is null")
    int placeIfUnplaced(
            @Param("ids") java.util.Collection<UUID> ids,
            @Param("folderId") UUID folderId,
            @Param("updatedAt") Instant updatedAt);
}
