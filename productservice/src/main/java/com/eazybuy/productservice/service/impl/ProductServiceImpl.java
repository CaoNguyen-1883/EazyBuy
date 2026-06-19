package com.eazybuy.productservice.service.impl;

import com.eazybuy.productservice.dto.ProductRequest;
import com.eazybuy.productservice.dto.ProductResponse;
import com.eazybuy.productservice.entity.Category;
import com.eazybuy.productservice.entity.Product;
import com.eazybuy.productservice.exception.CategoryNotFoundException;
import com.eazybuy.productservice.exception.InsufficientStockException;
import com.eazybuy.productservice.exception.ProductNotFoundException;
import com.eazybuy.productservice.repository.CategoryRepository;
import com.eazybuy.productservice.repository.ProductRepository;
import com.eazybuy.productservice.service.ProductService;
import com.eazybuy.productservice.specification.ProductSpecification;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    @Override
    @Transactional(readOnly = true)
    public Page<ProductResponse> search(String keyword, Long categoryId,
                                         BigDecimal minPrice, BigDecimal maxPrice,
                                         Pageable pageable) {
        Specification<Product> spec = ProductSpecification.filterBy(
                keyword, categoryId, minPrice, maxPrice);
        return productRepository.findAll(spec, pageable)
                .map(ProductResponse::fromEntity);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ProductResponse> findAll(Pageable pageable) {
        return productRepository.findByIsActiveTrue(pageable)
                .map(ProductResponse::fromEntity);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ProductResponse> findByCategoryId(Long categoryId, Pageable pageable) {
        return productRepository.findByCategoryIdAndIsActiveTrue(categoryId, pageable)
                .map(ProductResponse::fromEntity);
    }

    @Override
    @Transactional(readOnly = true)
    public ProductResponse findById(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));
        return ProductResponse.fromEntity(product);
    }

    @Override
    public ProductResponse create(ProductRequest request) {
        log.debug("Creating product: {}", request.getName());

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new CategoryNotFoundException(request.getCategoryId()));

        Product product = Product.builder()
                .name(request.getName())
                .sku(request.getSku())
                .description(request.getDescription())
                .price(request.getPrice())
                .imageUrl(request.getImageUrl())
                .stockQuantity(request.getStockQuantity() != null ? request.getStockQuantity() : 100)
                .category(category)
                .isActive(true)
                .build();

        product = productRepository.save(product);
        log.info("Product created: id={}, name={}", product.getId(), product.getName());
        return ProductResponse.fromEntity(product);
    }

    @Override
    public ProductResponse update(Long id, ProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new CategoryNotFoundException(request.getCategoryId()));

        product.setName(request.getName());
        product.setSku(request.getSku());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setImageUrl(request.getImageUrl());
        if (request.getStockQuantity() != null) {
            product.setStockQuantity(request.getStockQuantity());
        }
        product.setCategory(category);

        product = productRepository.save(product);
        log.info("Product updated: id={}", product.getId());
        return ProductResponse.fromEntity(product);
    }

    @Override
    public void delete(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));

        // Soft delete
        product.setIsActive(false);
        productRepository.save(product);
        log.info("Product soft-deleted: id={}", id);
    }

    @Override
    public void decrementStock(Long id, int quantity) {
        int updated = productRepository.decrementStock(id, quantity);
        if (updated == 0) {
            throw new InsufficientStockException(id);
        }
        log.info("Stock decremented: productId={}, qty={}", id, quantity);
    }

    @Override
    public void incrementStock(Long id, int quantity) {
        int updated = productRepository.incrementStock(id, quantity);
        if (updated == 0) {
            throw new ProductNotFoundException(id);
        }
        log.info("Stock incremented: productId={}, qty={}", id, quantity);
    }
}
