package com.eazybuy.productservice.controller;

import com.eazybuy.productservice.dto.ProductRequest;
import com.eazybuy.productservice.dto.ProductResponse;
import com.eazybuy.productservice.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;

import java.math.BigDecimal;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/products")
@RequiredArgsConstructor
@Tag(name = "Products", description = "Product catalog management")
public class ProductController {

    private final ProductService productService;

    @Operation(summary = "List active products (paginated) with optional filters")
    @GetMapping
    public ResponseEntity<Page<ProductResponse>> listProducts(
            @Parameter(description = "Search keyword (name/description)") @RequestParam(required = false) String keyword,
            @Parameter(description = "Filter by category ID") @RequestParam(required = false) Long categoryId,
            @Parameter(description = "Minimum price") @RequestParam(required = false) BigDecimal minPrice,
            @Parameter(description = "Maximum price") @RequestParam(required = false) BigDecimal maxPrice,
            @Parameter(description = "Pagination and sorting") Pageable pageable) {
        if (keyword != null || minPrice != null || maxPrice != null || categoryId != null) {
            return ResponseEntity.ok(productService.search(keyword, categoryId, minPrice, maxPrice, pageable));
        }
        return ResponseEntity.ok(productService.findAll(pageable));
    }

    @Operation(summary = "Get product by ID")
    @GetMapping("/{id}")
    public ResponseEntity<ProductResponse> getProduct(@PathVariable Long id) {
        return ResponseEntity.ok(productService.findById(id));
    }

    @Operation(summary = "Create product (ADMIN only)")
    @PostMapping
    public ResponseEntity<ProductResponse> createProduct(@Valid @RequestBody ProductRequest request) {
        ProductResponse response = productService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @Operation(summary = "Update product (ADMIN only)")
    @PutMapping("/{id}")
    public ResponseEntity<ProductResponse> updateProduct(
            @PathVariable Long id, @Valid @RequestBody ProductRequest request) {
        return ResponseEntity.ok(productService.update(id, request));
    }

    @Operation(summary = "Delete product — soft delete (ADMIN only)")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable Long id) {
        productService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Decrement stock (internal orchestration)")
    @PutMapping("/{id}/decrement-stock")
    public ResponseEntity<Void> decrementStock(@PathVariable Long id, @RequestParam int qty) {
        productService.decrementStock(id, qty);
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "Restore stock (compensation)")
    @PutMapping("/{id}/restore-stock")
    public ResponseEntity<Void> restoreStock(@PathVariable Long id, @RequestParam int qty) {
        productService.incrementStock(id, qty);
        return ResponseEntity.ok().build();
    }
}
