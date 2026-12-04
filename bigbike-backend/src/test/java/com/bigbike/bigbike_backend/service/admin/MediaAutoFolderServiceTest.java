package com.bigbike.bigbike_backend.service.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.bigbike.bigbike_backend.persistence.entity.media.MediaEntity;
import com.bigbike.bigbike_backend.persistence.entity.media.MediaFolderEntity;
import com.bigbike.bigbike_backend.persistence.repository.media.MediaFolderJpaRepository;
import com.bigbike.bigbike_backend.persistence.repository.media.MediaJpaRepository;
import jakarta.persistence.EntityManager;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.hibernate.SessionFactory;
import org.hibernate.boot.MetadataSources;
import org.hibernate.boot.registry.StandardServiceRegistry;
import org.hibernate.boot.registry.StandardServiceRegistryBuilder;
import org.hibernate.resource.jdbc.spi.StatementInspector;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.jpa.repository.support.JpaRepositoryFactory;
import org.springframework.jdbc.core.JdbcTemplate;

/** Isolated H2 fixture: real media queries over stubbed source rows; no Spring application is started. */
class MediaAutoFolderServiceTest {

    private static final Instant UPLOADED_AT = Instant.parse("2026-08-29T00:00:00Z");

    private final List<String> statements = new ArrayList<>();
    private final Map<String, List<Map<String, Object>>> sourceRows = new HashMap<>();

    private StandardServiceRegistry registry;
    private SessionFactory sessionFactory;
    private EntityManager entityManager;
    private MediaAutoFolderService service;

    @BeforeEach
    void setUp() {
        registry = new StandardServiceRegistryBuilder()
                .applySetting("hibernate.connection.driver_class", "org.h2.Driver")
                .applySetting("hibernate.connection.url", "jdbc:h2:mem:media-auto-folder;DB_CLOSE_DELAY=-1")
                .applySetting("hibernate.hbm2ddl.auto", "create-drop")
                .applySetting("hibernate.session_factory.statement_inspector", (StatementInspector) sql -> {
                    statements.add(sql);
                    return sql;
                }).build();
        sessionFactory = new MetadataSources(registry)
                .addAnnotatedClass(MediaEntity.class)
                .addAnnotatedClass(MediaFolderEntity.class)
                .buildMetadata().buildSessionFactory();
        entityManager = sessionFactory.createEntityManager();
        entityManager.getTransaction().begin();

        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        when(jdbc.queryForList(anyString(), any(Object[].class))).thenAnswer(invocation -> {
            String sql = invocation.getArgument(0, String.class);
            return sourceRows.entrySet().stream()
                    .filter(source -> sql.startsWith(source.getKey()))
                    .map(Map.Entry::getValue)
                    .findFirst().orElse(List.of());
        });
        @SuppressWarnings("unchecked")
        ObjectProvider<EntityManager> entityManagerProvider = mock(ObjectProvider.class);
        when(entityManagerProvider.getIfAvailable()).thenReturn(entityManager);
        JpaRepositoryFactory repositories = new JpaRepositoryFactory(entityManager);
        service = new MediaAutoFolderService(
                repositories.getRepository(MediaJpaRepository.class),
                repositories.getRepository(MediaFolderJpaRepository.class),
                jdbc,
                entityManagerProvider);
    }

    @AfterEach
    void tearDown() {
        entityManager.getTransaction().rollback();
        entityManager.close();
        sessionFactory.close();
        StandardServiceRegistryBuilder.destroy(registry);
    }

    @Test
    void placesOnlyUnassignedProductMediaAndPreservesManualFolderChoice() {
        UUID ls2 = folder("products:ls2");
        UUID chosenByHand = folder("root:illustrations");
        UUID unassigned = media("uploads/new.jpg", null, "ACTIVE");
        UUID manuallyPlaced = media("uploads/manual.jpg", chosenByHand, "ACTIVE");
        UUID deleted = media("uploads/deleted.jpg", null, "DELETED");
        UUID notAttached = media("uploads/other-product.jpg", null, "ACTIVE");
        ls2Product(row("image_id", unassigned, "description", "uploads/manual.jpg uploads/deleted.jpg"));

        service.placeProduct("product-1");

        assertThat(reload(unassigned).getFolderId()).isEqualTo(ls2);
        assertThat(reload(unassigned).getUpdatedAt()).isAfter(UPLOADED_AT);
        assertThat(reload(manuallyPlaced).getFolderId()).isEqualTo(chosenByHand);
        assertThat(reload(manuallyPlaced).getUpdatedAt()).isEqualTo(UPLOADED_AT);
        assertThat(reload(deleted).getFolderId()).isNull();
        assertThat(reload(notAttached).getFolderId()).isNull();
    }

    @Test
    void leavesNewProductMediaUncategorizedWhenItsSystemFolderWasDeleted() {
        UUID unassigned = media("uploads/new.jpg", null, "ACTIVE");
        ls2Product(row("image_id", unassigned));

        service.placeProduct("product-1");

        assertThat(reload(unassigned).getFolderId()).isNull();
    }

    @Test
    void placesImagesOfEveryVariantWithOneReadOfTheLibrary() {
        UUID ls2 = folder("products:ls2");
        UUID cover = media("uploads/cover.jpg", null, "ACTIVE");
        UUID byPath = media("uploads/red.jpg", null, "ACTIVE");
        UUID byId = media("uploads/blue.jpg", null, "ACTIVE");
        UUID inGallery = media("uploads/blue-side.jpg", null, "ACTIVE");
        UUID notAttached = media("uploads/other-product.jpg", null, "ACTIVE");
        ls2Product(row("image_url", "/media/uploads/cover.jpg"));
        sourceRows.put("SELECT * FROM product_variants", List.of(
                row("image_url", "https://bigbike.vn/media/Uploads/RED.jpg"),
                row("image_id", byId),
                row("sku", "LS2-NO-IMAGE")));
        sourceRows.put("SELECT pvg.*", List.of(
                row("image_url", "/media/uploads/blue-side.jpg"),
                row("image_url", "/media/uploads/not-in-library.jpg")));
        entityManager.flush();
        statements.clear();

        service.placeProduct("product-1");

        List<String> libraryStatements = statements.stream().filter(sql -> sql.contains(" media ")).toList();
        assertThat(libraryStatements).hasSize(2);
        assertThat(libraryStatements.get(0)).startsWith("select").doesNotContain("metadata", "sizes");
        assertThat(libraryStatements.get(1)).startsWith("update");
        assertThat(List.of(cover, byPath, byId, inGallery))
                .allSatisfy(id -> assertThat(reload(id).getFolderId()).isEqualTo(ls2));
        assertThat(reload(notAttached).getFolderId()).isNull();
    }

    @Test
    void keepsTheFirstFolderWhenOneImageIsBothCategoryImageAndBanner() {
        UUID categories = folder("root:categories");
        UUID banners = folder("root:banners");
        UUID shared = media("uploads/shared.jpg", null, "ACTIVE");
        UUID bannerOnly = media("uploads/banner.jpg", null, "ACTIVE");
        sourceRows.put("SELECT * FROM categories", List.of(row(
                "image_url", "/media/uploads/shared.jpg",
                "banner_url", "/media/uploads/shared.jpg /media/uploads/banner.jpg")));

        service.placeCategory("category-1");

        assertThat(reload(shared).getFolderId()).isEqualTo(categories);
        assertThat(reload(bannerOnly).getFolderId()).isEqualTo(banners);
    }

    private void ls2Product(Map<String, Object> product) {
        sourceRows.put("SELECT * FROM products", List.of(product));
        sourceRows.put("SELECT b.name, b.slug", List.of(row("name", "LS2", "slug", "ls2")));
    }

    private UUID folder(String systemKey) {
        MediaFolderEntity folder = new MediaFolderEntity();
        folder.setName("Đã đổi tên " + systemKey);
        folder.setSlug(systemKey.replace(':', '-'));
        folder.setSystemKey(systemKey);
        folder.setCreatedAt(UPLOADED_AT);
        folder.setUpdatedAt(UPLOADED_AT);
        entityManager.persist(folder);
        return folder.getId();
    }

    private UUID media(String filePath, UUID folderId, String status) {
        MediaEntity media = new MediaEntity();
        media.setFilePath(filePath);
        media.setPublicUrl("/media/" + filePath);
        media.setStorageProvider("MINIO");
        media.setStatus(status);
        media.setFolderId(folderId);
        media.setCreatedAt(UPLOADED_AT);
        media.setUpdatedAt(UPLOADED_AT);
        entityManager.persist(media);
        return media.getId();
    }

    private MediaEntity reload(UUID id) {
        entityManager.flush();
        entityManager.clear();
        return entityManager.find(MediaEntity.class, id);
    }

    private static Map<String, Object> row(Object... values) {
        Map<String, Object> row = new HashMap<>();
        for (int i = 0; i < values.length; i += 2) {
            row.put((String) values[i], values[i + 1]);
        }
        return row;
    }
}
